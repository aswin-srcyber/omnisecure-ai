import { createFileRoute, Link, Outlet, redirect, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LayoutDashboard, FileText, Search, MessageSquare, Users, Settings, LogOut, Menu, Clock, Copy, Building2, UserRound, UserCog } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";
import { useMembership } from "@/hooks/use-membership";
import { usePrefs, applyTheme } from "@/hooks/use-prefs";
import { useSignOut } from "@/hooks/use-sign-out";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import logo from "@/assets/logo.png.asset.json";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    if (!context.session?.user) throw redirect({ to: "/auth" });
  },
  component: AppLayout,
});

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/knowledge", label: "Knowledge", icon: FileText },
  { to: "/search", label: "Search", icon: Search },
  { to: "/chat", label: "AI Assistant", icon: MessageSquare },
  { to: "/team", label: "Team", icon: Users },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

function AppLayout() {
  const { data: session } = lovable.auth.useSession();
  const { data: me, isLoading } = useMembership();
  const { prefs } = usePrefs();
  const signOut = useSignOut();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  useEffect(() => { applyTheme(prefs.theme); }, [prefs.theme]);

  const locale = prefs.language || "en";
  const openAccount = () => {
    const { error } = lovable.auth.openAccount({ locale });
    if (error) toast.error(error.message || "Account page unavailable");
  };

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">Loading…</div>;
  if (!me || me.status === "rejected") return <Onboarding onSignOut={signOut} rejected={me?.status === "rejected"} />;
  if (me.status === "pending") return <Pending company={me.companies?.name} onSignOut={signOut} />;

  const displayLabel = prefs.displayName || me.full_name || session?.user?.name || me.email || session?.user?.email || "Account";

  return (
    <div className="min-h-screen bg-background md:grid md:grid-cols-[240px_1fr]">
      <aside className={`${open ? "block" : "hidden"} border-b border-border bg-sidebar md:sticky md:top-0 md:block md:h-screen md:border-b-0 md:border-r`}>
        <div className="flex h-full flex-col p-4">
          <Link to="/" className="mb-6 hidden items-center gap-2 px-2 font-semibold text-foreground md:flex">
            <img src={logo.url} alt="" className="h-5 w-auto" /> Omnisecure AI
          </Link>
          <p className="mb-2 px-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">{me.role === "organiser" ? "Organiser mode" : "Employee mode"}</p>
          <nav className="space-y-1">
            {nav.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${path.startsWith(to) ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"}`}>
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto border-t border-border pt-4">
            <div className="flex items-center gap-2.5 px-2">
              {session?.user?.image && (
                <img src={session.user.image} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
              )}
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">{displayLabel}</p>
                <p className="truncate text-xs text-muted-foreground">{me.companies?.name} · {me.employee_id}</p>
              </div>
            </div>
            <button type="button" onClick={openAccount} className="mt-3 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
              <UserCog className="h-4 w-4" /> Manage account
            </button>
            <button type="button" onClick={signOut} className="mt-1 flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-sidebar-accent hover:text-foreground">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </aside>
      <div className="min-w-0">
        <header className="flex h-14 items-center justify-between border-b border-border px-4 md:hidden">
          <span className="flex items-center gap-2 font-semibold text-foreground"><img src={logo.url} alt="" className="h-5 w-auto" /> Omnisecure AI</span>
          <button type="button" aria-label="Menu" onClick={() => setOpen((o) => !o)} className="rounded-md p-2 text-foreground hover:bg-secondary"><Menu className="h-5 w-5" /></button>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8"><Outlet /></main>
      </div>
    </div>
  );
}

function Pending({ company, onSignOut }: { company?: string; onSignOut: () => void }) {
  const qc = useQueryClient();
  return (
    <div className="flex min-h-screen items-center justify-center bg-hero bg-background px-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center">
        <Clock className="mx-auto h-10 w-10 text-primary" />
        <h1 className="mt-4 text-xl font-bold text-foreground">Waiting for approval</h1>
        <p className="mt-2 text-sm text-muted-foreground">Your request to join <strong className="text-foreground">{company}</strong> was sent. Once an organiser approves it, you'll get your employee ID and your dashboard opens.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["membership"] })}>Check again</Button>
          <Button variant="ghost" onClick={async () => { await supabase.rpc("cancel_my_request"); qc.invalidateQueries({ queryKey: ["membership"] }); }}>Cancel request</Button>
          <Button variant="ghost" onClick={onSignOut}>Sign out</Button>
        </div>
      </div>
    </div>
  );
}

function Onboarding({ onSignOut, rejected }: { onSignOut: () => void; rejected: boolean }) {
  const qc = useQueryClient();
  const [who, setWho] = useState<"organiser" | "employee">("organiser");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [code, setCode] = useState("");
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newCode, setNewCode] = useState<string | null>(null);
  useEffect(() => { if (sessionStorage.getItem("omni-mode") === "employee") setWho("employee"); }, []);

  async function run() {
    if (!name.trim()) { toast.error("Please enter your full name"); return; }
    if (!agree) { toast.error("Please accept the Terms and Conditions"); return; }
    setBusy(true);
    if (who === "organiser") {
      const { data, error } = await supabase.rpc("create_company", { _name: company, _full_name: name });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      setNewCode(data);
    } else {
      const { error } = await supabase.rpc("join_company", { _code: code, _full_name: name });
      setBusy(false);
      if (error) { toast.error(error.message); return; }
      toast.success("Access request sent");
      qc.invalidateQueries({ queryKey: ["membership"] });
    }
  }

  if (newCode) return (
    <div className="flex min-h-screen items-center justify-center bg-hero bg-background px-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center">
        <h1 className="text-xl font-bold text-foreground">Your company code</h1>
        <p className="mt-2 text-sm text-muted-foreground">Share it with employees so they can request access. For security it's stored scrambled, so it is shown <strong className="text-foreground">only now</strong>. You can create a new one anytime from Team.</p>
        <p className="mt-6 rounded-lg border border-border bg-background py-4 font-mono text-2xl font-bold tracking-widest text-foreground">{newCode}</p>
        <div className="mt-6 flex justify-center gap-2">
          <Button variant="outline" onClick={() => { navigator.clipboard.writeText(newCode); toast.success("Copied"); }}><Copy className="h-4 w-4" /> Copy</Button>
          <Button onClick={() => qc.invalidateQueries({ queryKey: ["membership"] })}>Open dashboard</Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen items-center justify-center bg-hero bg-background px-6 py-12">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Set up your access</h1>
        {rejected && <p className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-foreground">Your previous request was not approved. You can try again with a valid code.</p>}
        <div role="tablist" className="mt-6 grid grid-cols-2 gap-1 rounded-lg border border-border bg-background p-1">
          {([["organiser", "Organiser", Building2], ["employee", "Employee", UserRound]] as const).map(([v, label, Icon]) => (
            <button key={v} role="tab" aria-selected={who === v} type="button" onClick={() => setWho(v)}
              className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${who === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">{who === "organiser" ? "Create your company. You'll get a secure company code to share with employees." : "Enter the company code from your organiser. They'll approve your request and assign your employee ID."}</p>
        <div className="mt-4 space-y-4">
          <div className="space-y-2"><Label htmlFor="fn">Your full name</Label><Input id="fn" value={name} onChange={(e) => setName(e.target.value)} /></div>
          {who === "organiser"
            ? <div className="space-y-2"><Label htmlFor="cn">Company name</Label><Input id="cn" value={company} onChange={(e) => setCompany(e.target.value)} /></div>
            : <div className="space-y-2"><Label htmlFor="cc">Company code</Label><Input id="cc" placeholder="12-character code" value={code} onChange={(e) => setCode(e.target.value)} /></div>}
          <label className="flex items-start gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
            <span>I accept the <Link to="/terms" className="text-primary hover:underline">Terms and Conditions</Link>.</span>
          </label>
          <Button className="w-full" disabled={busy || (who === "organiser" ? !company.trim() : !code.trim())} onClick={run}>
            {who === "organiser" ? "Create company" : "Request access"}
          </Button>
        </div>
        <button type="button" onClick={onSignOut} className="mt-6 text-sm text-muted-foreground hover:text-foreground">Sign out</button>
      </div>
    </div>
  );
}