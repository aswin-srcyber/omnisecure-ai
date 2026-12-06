import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Search as SearchIcon } from "lucide-react";
import { useDocuments } from "@/hooks/use-documents";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authenticated/search")({
  validateSearch: (s: Record<string, unknown>): { q?: string } => (typeof s["q"] === "string" && s["q"] ? { q: s["q"] } : {}),
  head: () => ({
    meta: [
      { title: "Search — Omnisecure AI" },
      { name: "description", content: "Search your company's private documents, projects, and summaries." },
      { property: "og:title", content: "Search — Omnisecure AI" },
      { property: "og:description", content: "Search your company's private documents, projects, and summaries." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
});

function snippet(text: string, term: string) {
  const i = text.toLowerCase().indexOf(term.toLowerCase());
  if (i < 0) return text.slice(0, 180);
  return (i > 60 ? "…" : "") + text.slice(Math.max(0, i - 60), i + 140) + "…";
}

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: docs = [] } = useDocuments();
  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    return docs
      .map((d) => {
        const hay = `${d.title} ${d.project ?? ""} ${d.summary ?? ""} ${d.content}`.toLowerCase();
        const score = terms.reduce((s, t) => s + (hay.split(t).length - 1) + (d.title.toLowerCase().includes(t) ? 5 : 0), 0);
        return { d, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);
  }, [q, docs]);

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Search</h1>
      <div className="relative mt-6">
        <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus className="h-12 pl-10" placeholder="Search titles, projects and content…" value={q}
          onChange={(e) => navigate({ search: e.target.value ? { q: e.target.value } : {}, replace: true })} />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{q ? `${results.length} result${results.length === 1 ? "" : "s"}` : `${docs.length} documents in your knowledge base`}</p>
      <div className="mt-4 space-y-3">
        {results.map(({ d }) => (
          <div key={d.id} className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold text-foreground">{d.title}</h3>
            <p className="text-xs text-muted-foreground">{d.project || "No project"}</p>
            <p className="mt-2 text-sm text-muted-foreground">{snippet(d.content, q.split(/\s+/)[0] ?? "")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}