create extension if not exists pgcrypto with schema extensions;

create type public.company_role as enum ('organiser','employee');
create type public.membership_status as enum ('pending','approved','rejected');

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  join_code text,
  join_code_hash text,
  code_rotated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
comment on column public.companies.join_code is 'DEPRECATED: replaced by join_code_hash';

create table public.memberships (
  user_id uuid primary key,
  company_id uuid not null references public.companies(id) on delete cascade,
  role public.company_role not null default 'employee',
  status public.membership_status not null default 'approved',
  employee_id text,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);
create unique index memberships_employee_id_uniq on public.memberships(company_id, employee_id) where employee_id is not null;

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  created_by uuid not null default auth.uid(),
  title text not null,
  project text,
  content text not null default '',
  summary text,
  file_path text,
  created_at timestamptz not null default now()
);
create index documents_company_idx on public.documents(company_id, created_at desc);

create table public.user_settings (
  user_id uuid primary key default auth.uid(),
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  company_id uuid,
  kind text not null default 'feedback',
  message text not null,
  created_at timestamptz not null default now()
);

grant select on public.companies to authenticated;
grant select on public.memberships to authenticated;
grant select, insert, update, delete on public.documents to authenticated;
grant select, insert, update, delete on public.user_settings to authenticated;
grant select, insert on public.feedback to authenticated;
grant all on public.companies, public.memberships, public.documents, public.user_settings, public.feedback to service_role;

alter table public.companies enable row level security;
alter table public.memberships enable row level security;
alter table public.documents enable row level security;
alter table public.user_settings enable row level security;
alter table public.feedback enable row level security;

create or replace function public.my_company() returns uuid language sql stable security definer set search_path=public as $$
  select company_id from public.memberships where user_id = auth.uid() and status='approved' $$;
create or replace function public.is_organiser() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.memberships where user_id = auth.uid() and role='organiser' and status='approved') $$;
revoke execute on function public.my_company(), public.is_organiser() from public, anon;
grant execute on function public.my_company(), public.is_organiser() to authenticated;

create policy "members see own company" on public.companies for select to authenticated using (id = public.my_company());
create policy "see colleagues or self" on public.memberships for select to authenticated using (user_id = auth.uid() or company_id = public.my_company());
create policy "members read docs" on public.documents for select to authenticated using (company_id = public.my_company());
create policy "members add docs" on public.documents for insert to authenticated with check (company_id = public.my_company() and created_by = auth.uid());
create policy "owner or organiser edits" on public.documents for update to authenticated using (company_id = public.my_company() and (created_by = auth.uid() or public.is_organiser()));
create policy "owner or organiser deletes" on public.documents for delete to authenticated using (company_id = public.my_company() and (created_by = auth.uid() or public.is_organiser()));
create policy "own settings" on public.user_settings for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "send feedback" on public.feedback for insert to authenticated with check (user_id = auth.uid() and kind in ('bug','feedback','help') and length(message) between 1 and 5000);
create policy "read own or as organiser" on public.feedback for select to authenticated using (user_id = auth.uid() or (company_id = public.my_company() and public.is_organiser()));

create or replace function public.gen_code() returns text language sql volatile set search_path=public as $$
  select upper(substr(encode(extensions.gen_random_bytes(9),'hex'),1,12)) $$;
revoke execute on function public.gen_code() from public, anon, authenticated;

create or replace function public.create_company(_name text, _full_name text) returns text language plpgsql security definer set search_path=public as $$
declare cid uuid; c text := public.gen_code();
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists(select 1 from memberships where user_id=auth.uid()) then raise exception 'You already belong to a company'; end if;
  if coalesce(trim(_name),'') = '' then raise exception 'Company name required'; end if;
  insert into companies(name, join_code_hash) values (trim(_name), encode(extensions.digest(c,'sha256'),'hex')) returning id into cid;
  insert into memberships(user_id, company_id, role, status, employee_id, full_name, email)
    values (auth.uid(), cid, 'organiser', 'approved', 'ORG-0001', _full_name, nullif(auth.jwt() ->> 'email', ''));
  return c;
end $$;

create or replace function public.join_company(_code text, _full_name text) returns uuid language plpgsql security definer set search_path=public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if exists(select 1 from memberships where user_id=auth.uid() and status <> 'rejected') then raise exception 'You already have a company membership or request'; end if;
  select id into cid from companies where join_code_hash = encode(extensions.digest(upper(trim(_code)),'sha256'),'hex');
  if cid is null then raise exception 'Invalid company code'; end if;
  delete from memberships where user_id=auth.uid() and status='rejected';
  insert into memberships(user_id, company_id, role, status, full_name, email)
    values (auth.uid(), cid, 'employee', 'pending', _full_name, nullif(auth.jwt() ->> 'email', ''));
  return cid;
end $$;

create or replace function public.rotate_join_code() returns text language plpgsql security definer set search_path=public as $$
declare c text := public.gen_code();
begin
  if not public.is_organiser() then raise exception 'Only organisers'; end if;
  update companies set join_code_hash = encode(extensions.digest(c,'sha256'),'hex'), code_rotated_at = now() where id = public.my_company();
  return c;
end $$;

create or replace function public.set_member_role(_user uuid, _role public.company_role) returns void language plpgsql security definer set search_path=public as $$
begin
  if not public.is_organiser() then raise exception 'Only organisers'; end if;
  if _user = auth.uid() then raise exception 'You cannot change your own role'; end if;
  update memberships set role=_role where user_id=_user and company_id=public.my_company();
end $$;

create or replace function public.review_member(_user uuid, _approve boolean) returns text language plpgsql security definer set search_path=public as $$
declare cid uuid := public.my_company(); eid text;
begin
  if not public.is_organiser() then raise exception 'Only organisers'; end if;
  if not exists(select 1 from memberships where user_id=_user and company_id=cid and status='pending') then raise exception 'No pending request'; end if;
  if _approve then
    select 'EMP-' || lpad((coalesce(max(substring(employee_id from 5)::int),0)+1)::text, 4, '0') into eid
      from memberships where company_id=cid and employee_id like 'EMP-%';
    update memberships set status='approved', employee_id=eid where user_id=_user;
  else
    update memberships set status='rejected' where user_id=_user;
  end if;
  return eid;
end $$;

create or replace function public.cancel_my_request() returns void language plpgsql security definer set search_path=public as $$
begin delete from memberships where user_id=auth.uid() and status in ('pending','rejected'); end $$;

revoke execute on function public.create_company(text,text), public.join_company(text,text), public.rotate_join_code(), public.set_member_role(uuid, public.company_role), public.review_member(uuid,boolean), public.cancel_my_request() from public, anon;
grant execute on function public.create_company(text,text), public.join_company(text,text), public.rotate_join_code(), public.set_member_role(uuid, public.company_role), public.review_member(uuid,boolean), public.cancel_my_request() to authenticated;

create policy "company members read files" on storage.objects for select to authenticated using (bucket_id='documents' and (storage.foldername(name))[1] = public.my_company()::text);
create policy "company members upload files" on storage.objects for insert to authenticated with check (bucket_id='documents' and (storage.foldername(name))[1] = public.my_company()::text);
create policy "owner or organiser delete files" on storage.objects for delete to authenticated using (bucket_id='documents' and (storage.foldername(name))[1] = public.my_company()::text and (owner = auth.uid() or public.is_organiser()));