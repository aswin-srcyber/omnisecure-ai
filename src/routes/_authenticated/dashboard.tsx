import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, FolderKanban, Sparkles, Users, ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useMembership } from "@/hooks/use-membership";
import { useDocuments } from "@/hooks/use-documents";
import { supabase } from "@/integrations/supabase/client";
import { FastSearch } from "@/components/app/FastSearch";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Omnisecure AI" },
      { name: "description", content: "Overview of your company knowledge base, projects, and team activity." },
      { property: "og:title", content: "Dashboard — Omnisecure AI" },
      { property: "og:description", content: "Overview of your company knowledge base, projects, and team activity." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { data: me } = useMembership();
  const { data: docs = [] } = useDocuments();
  const { data: members = 0 } = useQuery({
    queryKey: ["members-count"],
    queryFn: async () => (await supabase.from("memberships").select("user_id", { count: "exact", head: true }).eq("status", "approved")).count ?? 0,
  });
  const projects = new Set(docs.map((d) => d.project).filter(Boolean)).size;
  const summarised = docs.filter((d) => d.summary).length;
  const stats = [
    { label: "Documents", value: docs.length, icon: FileText },
    { label: "Projects", value: projects, icon: FolderKanban },
    { label: "AI summaries", value: summarised, icon: Sparkles },
    { label: "Team members", value: members, icon: Users },
  ];
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Welcome{me?.full_name ? `, ${me.full_name.split(" ")[0]}` : ""}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{me?.companies?.name} knowledge base</p>
      <div className="mt-6"><FastSearch /></div>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5">
            <Icon className="h-5 w-5 text-primary" />
            <p className="mt-4 text-3xl font-bold text-foreground">{value}</p>
            <p className="text-sm text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[
          { to: "/knowledge", t: "Upload knowledge", d: "Add PDFs, Word docs or notes." },
          { to: "/chat", t: "Ask the assistant", d: "Get cited answers from your records." },
          { to: "/search", t: "Search records", d: "Find documents by keyword." },
        ].map((a) => (
          <Link key={a.to} to={a.to} className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40">
            <p className="flex items-center justify-between font-semibold text-foreground">{a.t}<ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary" /></p>
            <p className="mt-1 text-sm text-muted-foreground">{a.d}</p>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 font-semibold text-foreground">Recent activity</h2>
      <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
        {docs.slice(0, 6).map((d) => (
          <div key={d.id} className="flex items-center justify-between gap-4 px-5 py-3">
            <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{d.title}</p><p className="text-xs text-muted-foreground">{d.project || "No project"}</p></div>
            <span className="shrink-0 text-xs text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</span>
          </div>
        ))}
        {!docs.length && <p className="px-5 py-8 text-center text-sm text-muted-foreground">No documents yet. <Link to="/knowledge" className="text-primary hover:underline">Upload your first one</Link>.</p>}
      </div>
    </div>
  );
}