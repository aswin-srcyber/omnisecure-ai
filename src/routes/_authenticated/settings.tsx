import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  UserRound, Brain, Building2, CalendarClock, Bug, ShieldCheck, HardDrive, Bell, KeyRound, SunMoon, Lock,
  Languages, FileText, LogOut, MessageSquareHeart, Info, LifeBuoy, Trash2, Plus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";
import { useMembership } from "@/hooks/use-membership";
import { useDocuments } from "@/hooks/use-documents";
import { usePrefs, applyTheme, type Prefs } from "@/hooks/use-prefs";
import { useSignOut } from "@/hooks/use-sign-out";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";

const SECTIONS = [
  ["personalisation", "Personalisation", UserRound], ["memory", "Memory", Brain], ["workspace", "Workspace", Building2],
  ["scheduled", "Scheduled", CalendarClock], ["bug", "Report bug", Bug], ["security", "Security and login", ShieldCheck],
  ["storage", "Storage", HardDrive], ["notifications", "Notifications", Bell], ["permissions", "Permissions", KeyRound],
  ["color", "Color mode", SunMoon], ["privacy", "Privacy", Lock], ["language", "App language", Languages],
  ["terms", "Terms of use", FileText], ["feedback", "Feedback", MessageSquareHeart], ["about", "About us", Info],
  ["help", "Help", LifeBuoy], ["signout", "Sign out", LogOut],
] as const;
type SectionId = (typeof SECTIONS)[number][0];
const IDS = SECTIONS.map((s) => s[0]) as readonly string[];

export const Route = createFileRoute("/_authenticated/settings")({
  validateSearch: (s: Record<string, unknown>): { s?: SectionId } =>
    typeof s["s"] === "string" && IDS.includes(s["s"]) ? { s: s["s"] as SectionId } : {},
  head: () => ({
    meta: [
      { title: "Settings — Omnisecure AI" },
      { name: "description", content: "Personalise Omnisecure AI, manage memory, workspace preferences, storage, and security." },
      { property: "og:title", content: "Settings — Omnisecure AI" },
      { property: "og:description", content: "Personalise Omnisecure AI, manage memory, workspace preferences, storage, and security." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { s = "personalisation" } = Route.useSearch();
  const current = SECTIONS.find((x) => x[0] === s)!;
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
      <div className="mt-6 grid gap-6 md:grid-cols-[220px_1fr]">
        <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto md:flex-col">
          {SECTIONS.map(([id, label, Icon]) => (
            <Link key={id} to="/settings" search={{ s: id }}
              className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-sm ${s === id ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}>
              <Icon className="h-4 w-4" /> {label}
            </Link>
          ))}
        </nav>
        <section className="min-w-0 rounded-xl border border-border bg-card p-6">
          <h2 className="mb-5 text-lg font-semibold text-foreground">{current[1]}</h2>
          <Section id={s} />
        </section>
      </div>
    </div>
  );
}

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border py-4 first:pt-0 last:border-0">
      <div className="min-w-0"><p className="text-sm font-medium text-foreground">{title}</p>{desc && <p className="text-xs text-muted-foreground">{desc}</p>}</div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Section({ id }: { id: SectionId }) {
  switch (id) {
    case "personalisation": return <Personalisation />;
    case "memory": return <Memory />;
    case "workspace": return <Workspace />;
    case "scheduled": return <Scheduled />;
    case "bug": return <SendForm kind="bug" label="Describe the bug" hint="What happened, and what did you expect?" />;
    case "security": return <Security />;
    case "storage": return <Storage />;
    case "notifications": return <Notifications />;
    case "permissions": return <Permissions />;
    case "color": return <ColorMode />;
    case "privacy": return <Privacy />;
    case "language": return <Language />;
    case "terms": return <div className="space-y-3 text-sm text-muted-foreground"><p>Read how company data, confidentiality, acceptable use and permissions work.</p><Button asChild variant="outline"><Link to="/terms">Open Terms and Conditions</Link></Button></div>;
    case "feedback": return <SendForm kind="feedback" label="Your feedback" hint="Ideas, praise or anything we can do better." />;
    case "about": return <About />;
    case "help": return <Help />;
    case "signout": return <SignOutSection />;
  }
}

function useSave() {
  const { prefs, save } = usePrefs();
  const set = (patch: Partial<Prefs>, msg = "Saved") => save.mutate(patch, { onSuccess: () => toast.success(msg), onError: () => toast.error("Could not save") });
  return { prefs, set, saving: save.isPending };
}

function Personalisation() {
  const { prefs, set, saving } = useSave();
  const [name, setName] = useState(prefs.displayName ?? "");
  return (
    <div className="space-y-5">
      <div className="space-y-2"><Label htmlFor="dn">Display name</Label><Input id="dn" value={name} onChange={(e) => setName(e.target.value)} placeholder="How your name appears in the app" /></div>
      <div className="space-y-2">
        <Label>AI answer style</Label>
        <div className="flex gap-2">
          {(["concise", "detailed"] as const).map((t) => (
            <Button key={t} type="button" variant={prefs.tone === t ? "default" : "outline"} onClick={() => set({ tone: t })}>{t === "concise" ? "Concise" : "Detailed"}</Button>
          ))}
        </div>
      </div>
      <Button disabled={saving} onClick={() => set({ displayName: name.trim() })}>Save</Button>
    </div>
  );
}

function Memory() {
  const { prefs, set } = useSave();
  const [note, setNote] = useState("");
  const mem = prefs.memories ?? [];
  return (
    <div>
      <Row title="Let the assistant remember" desc="Saved notes are added to every AI Assistant question you ask.">
        <Switch checked={!!prefs.memoryEnabled} onCheckedChange={(v) => set({ memoryEnabled: v })} />
      </Row>
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!note.trim()) return; set({ memories: [...mem, note.trim().slice(0, 300)] }, "Memory added"); setNote(""); }}>
        <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I work on the Payments team" />
        <Button type="submit"><Plus className="h-4 w-4" /> Add</Button>
      </form>
      <ul className="mt-4 space-y-2">
        {mem.map((m, i) => (
          <li key={i} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm text-foreground">
            <span className="min-w-0 break-words">{m}</span>
            <button type="button" aria-label="Forget" onClick={() => set({ memories: mem.filter((_, j) => j !== i) }, "Forgotten")} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
          </li>
        ))}
        {!mem.length && <p className="text-sm text-muted-foreground">No memories saved.</p>}
      </ul>
      {!!mem.length && <Button variant="ghost" className="mt-3" onClick={() => set({ memories: [] }, "All memories cleared")}>Clear all</Button>}
    </div>
  );
}

function Workspace() {
  const { data: me } = useMembership();
  const { data: count = 0 } = useQuery({ queryKey: ["members-count"], queryFn: async () => (await supabase.from("memberships").select("user_id", { count: "exact", head: true }).eq("status", "approved")).count ?? 0 });
  return (
    <div>
      <Row title="Company"><span className="text-sm text-foreground">{me?.companies?.name}</span></Row>
      <Row title="Your role"><span className="text-sm text-foreground">{me?.role === "organiser" ? "Organiser" : "Employee"}</span></Row>
      <Row title="Employee ID"><span className="font-mono text-sm text-foreground">{me?.employee_id ?? "—"}</span></Row>
      <Row title="Members"><span className="text-sm text-foreground">{count}</span></Row>
      <Row title="Company code" desc="Organisers manage the code and access requests on the Team page."><Button asChild size="sm" variant="outline"><Link to="/team">Open Team</Link></Button></Row>
    </div>
  );
}

function Scheduled() {
  const { prefs, set } = useSave();
  const [title, setTitle] = useState("");
  const [at, setAt] = useState("");
  const list = [...(prefs.reminders ?? [])].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <div>
      <p className="text-sm text-muted-foreground">Plan reviews and follow-ups, like a yearly company code change.</p>
      <form className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]" onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !at) return; set({ reminders: [...list, { id: crypto.randomUUID(), title: title.trim(), at }] }, "Scheduled"); setTitle(""); setAt(""); }}>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Review Q3 project decisions" aria-label="Task" />
        <Input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} aria-label="When" />
        <Button type="submit">Schedule</Button>
      </form>
      <ul className="mt-4 space-y-2">
        {list.map((r) => {
          const due = new Date(r.at) < new Date();
          return (
            <li key={r.id} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
              <span className="min-w-0"><span className="block truncate text-sm text-foreground">{r.title}</span><span className={`text-xs ${due ? "text-destructive" : "text-muted-foreground"}`}>{new Date(r.at).toLocaleString()}{due ? " · due" : ""}</span></span>
              <button type="button" aria-label="Remove" onClick={() => set({ reminders: list.filter((x) => x.id !== r.id) }, "Removed")} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
            </li>
          );
        })}
        {!list.length && <p className="text-sm text-muted-foreground">Nothing scheduled.</p>}
      </ul>
    </div>
  );
}

function SendForm({ kind, label, hint }: { kind: "bug" | "feedback" | "help"; label: string; hint: string }) {
  const { data: me } = useMembership();
  const [msg, setMsg] = useState("");
  const send = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("feedback").insert({ kind, message: msg.trim(), company_id: me?.company_id ?? null });
      if (error) throw error;
    },
    onSuccess: () => { setMsg(""); toast.success("Thanks — we received it"); },
    onError: () => toast.error("Could not send"),
  });
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (msg.trim()) send.mutate(); }}>
      <Label htmlFor={`f-${kind}`}>{label}</Label>
      <Textarea id={`f-${kind}`} rows={5} maxLength={5000} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={hint} />
      <Button type="submit" disabled={send.isPending || !msg.trim()}>{send.isPending ? "Sending…" : "Send"}</Button>
    </form>
  );
}

function Security() {
  const { data: session } = lovable.auth.useSession();
  const { data: me } = useMembership();
  const { prefs } = usePrefs();
  const signOut = useSignOut();
  const email = me?.email || session?.user?.email || "—";
  return (
    <div>
      <Row title="Signed in as"><span className="text-sm text-foreground">{email}</span></Row>
      <Row title="Password and sign-in methods" desc="Update your password, email, or linked accounts on your hosted account page.">
        <Button
          variant="outline"
          onClick={() => {
            const { error } = lovable.auth.openAccount({ locale: prefs.language || "en" });
            if (error) toast.error(error.message || "Account page unavailable");
          }}
        >
          Manage account
        </Button>
      </Row>
      <Row title="Sign out" desc="Ends your session on this device.">
        <Button variant="outline" onClick={signOut}>Sign out</Button>
      </Row>
    </div>
  );
}

function Storage() {
  const { data: me } = useMembership();
  const { data: docs = [] } = useDocuments();
  const { data: bytes = 0 } = useQuery({
    queryKey: ["storage-usage", me?.company_id],
    enabled: !!me?.company_id,
    queryFn: async () => {
      const { data } = await supabase.storage.from("documents").list(me!.company_id, { limit: 1000 });
      return (data ?? []).reduce((n, f) => n + (Number((f.metadata as { size?: number } | null)?.size) || 0), 0);
    },
  });
  const limit = 1024 ** 3;
  const textBytes = docs.reduce((n, d) => n + d.content.length, 0);
  const fmt = (b: number) => b > 1024 ** 2 ? `${(b / 1024 ** 2).toFixed(1)} MB` : `${Math.round(b / 1024)} KB`;
  return (
    <div className="space-y-4">
      <div>
        <div className="flex justify-between text-sm"><span className="text-foreground">Company files</span><span className="text-muted-foreground">{fmt(bytes)} of 1 GB</span></div>
        <Progress className="mt-2" value={Math.min(100, (bytes / limit) * 100)} />
      </div>
      <Row title="Documents"><span className="text-sm text-foreground">{docs.length}</span></Row>
      <Row title="Files attached"><span className="text-sm text-foreground">{docs.filter((d) => d.file_path).length}</span></Row>
      <Row title="Searchable text"><span className="text-sm text-foreground">{fmt(textBytes)}</span></Row>
      <p className="text-xs text-muted-foreground">Each file can be up to 20 MB.</p>
    </div>
  );
}

function Notifications() {
  const { prefs, set } = useSave();
  const n = prefs.notifications ?? {};
  const items = [["approvals", "Access requests and approvals"], ["uploads", "New company documents"], ["weekly", "Weekly knowledge digest"]] as const;
  return <div>{items.map(([k, t]) => <Row key={k} title={t}><Switch checked={!!n[k]} onCheckedChange={(v) => set({ notifications: { ...n, [k]: v } })} /></Row>)}</div>;
}

function Permissions() {
  const { data: me } = useMembership();
  const rows: [string, boolean, boolean][] = [
    ["Search and read company knowledge", true, true], ["Ask the AI Assistant", true, true], ["Upload new documents", true, true],
    ["Delete own documents", true, true], ["Edit or delete anyone's documents", true, false], ["Approve or reject access requests", true, false],
    ["Assign employee IDs and roles", true, false], ["Change the company code", true, false],
  ];
  return (
    <div>
      <p className="mb-4 text-sm text-muted-foreground">You are an <strong className="text-foreground">{me?.role === "organiser" ? "Organiser" : "Employee"}</strong>. Organisers change roles on the Team page.</p>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Action</th><th className="pb-2 font-medium">Organiser</th><th className="pb-2 font-medium">Employee</th></tr></thead>
        <tbody>{rows.map(([a, o, e]) => <tr key={a} className="border-t border-border"><td className="py-2.5 text-foreground">{a}</td><td>{o ? "✓" : "—"}</td><td className="text-muted-foreground">{e ? "✓" : "—"}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

function ColorMode() {
  const { prefs, set } = useSave();
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {(["dark", "light", "system"] as const).map((t) => (
        <button key={t} type="button" onClick={() => { applyTheme(t); set({ theme: t }, "Color mode updated"); }}
          className={`rounded-lg border p-4 text-left text-sm capitalize ${prefs.theme === t ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:text-foreground"}`}>
          {t === "system" ? "Match device" : t}
        </button>
      ))}
    </div>
  );
}

function Privacy() {
  const { prefs, set } = useSave();
  const p = prefs.privacy ?? {};
  return (
    <div>
      <Row title="Keep my search history" desc="Used to suggest recent searches."><Switch checked={!!p.searchHistory} onCheckedChange={(v) => set({ privacy: { ...p, searchHistory: v } })} /></Row>
      <Row title="Share anonymous usage data" desc="Helps us improve Omnisecure AI."><Switch checked={!!p.shareUsage} onCheckedChange={(v) => set({ privacy: { ...p, shareUsage: v } })} /></Row>
      <p className="mt-4 text-xs text-muted-foreground">Your company's records are only visible to approved members of your company.</p>
    </div>
  );
}

function Language() {
  const { prefs, set } = useSave();
  const langs = [["en", "English"], ["hi", "हिन्दी (Hindi)"], ["ta", "தமிழ் (Tamil)"], ["ml", "മലയാളം (Malayalam)"], ["es", "Español"], ["fr", "Français"], ["de", "Deutsch"]];
  return (
    <div className="space-y-3">
      <Label htmlFor="lang">Language</Label>
      <select id="lang" value={prefs.language} onChange={(e) => set({ language: e.target.value }, "Language saved")}
        className="block w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground">
        {langs.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <p className="text-xs text-muted-foreground">The AI Assistant answers in your chosen language.</p>
    </div>
  );
}

function About() {
  return (
    <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
      <p><strong className="text-foreground">Omnisecure AI</strong> is a private knowledge base for one organisation. It remembers past projects, decisions and fixes, and shows the right ones to the right person.</p>
      <p>Capture → Understand → Retrieve → Discover. Every company's data is isolated, and employees only see what their company shares.</p>
      <p className="text-xs">Version 1.0</p>
    </div>
  );
}

function Help() {
  const faq = [
    ["How do employees join?", "Organisers share the company code from Team. Employees choose Employee mode, enter the code, and wait for approval."],
    ["I lost the company code", "Organisers can create a new one on the Team page. The old code stops working."],
    ["Which files can I upload?", "PDF, Word (.docx) and text files up to 20 MB, or paste text directly."],
    ["Why can't the assistant answer?", "It only answers from your company's documents. Upload the relevant records first."],
  ];
  return (
    <div>
      <div className="space-y-3">{faq.map(([q, a]) => <details key={q} className="rounded-md border border-border px-4 py-3"><summary className="cursor-pointer text-sm font-medium text-foreground">{q}</summary><p className="mt-2 text-sm text-muted-foreground">{a}</p></details>)}</div>
      <div className="mt-6"><SendForm kind="help" label="Still need help? Send us a message" hint="Tell us what you're trying to do." /></div>
    </div>
  );
}

function SignOutSection() {
  const signOut = useSignOut();
  return <div className="space-y-3"><p className="text-sm text-muted-foreground">Sign out of Omnisecure AI on this device.</p><Button variant="destructive" onClick={signOut}><LogOut className="h-4 w-4" /> Sign out</Button></div>;
}