import { useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Zap, FileText } from "lucide-react";
import { useDocuments } from "@/hooks/use-documents";

export function FastSearch() {
  const { data: docs = [] } = useDocuments();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA")) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const hits = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    return docs.filter((d) => `${d.title} ${d.project ?? ""} ${d.summary ?? ""} ${d.content}`.toLowerCase().includes(t)).slice(0, 6);
  }, [q, docs]);

  return (
    <div className="relative">
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) navigate({ to: "/search", search: { q: q.trim() } }); }}>
        <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input ref={ref} value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          aria-label="Search knowledge" placeholder="Search your company knowledge…"
          className="h-12 w-full rounded-xl border border-input bg-card pl-11 pr-20 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring" />
        <kbd className="absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">Ctrl K</kbd>
      </form>
      {open && q.trim() && (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-border bg-popover shadow-xl">
          <p className="flex items-center gap-1.5 border-b border-border px-4 py-2 text-xs text-muted-foreground"><Zap className="h-3 w-3 text-accent" /> Fast search · {hits.length} instant match{hits.length === 1 ? "" : "es"}</p>
          {hits.map((d) => (
            <button key={d.id} type="button" onMouseDown={() => navigate({ to: "/search", search: { q: q.trim() } })}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-secondary">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <span className="min-w-0"><span className="block truncate text-sm text-foreground">{d.title}</span><span className="block truncate text-xs text-muted-foreground">{d.project || "No project"}</span></span>
            </button>
          ))}
          <button type="button" onMouseDown={() => navigate({ to: "/chat" })} className="w-full border-t border-border px-4 py-2.5 text-left text-sm text-primary hover:bg-secondary">Ask the AI Assistant instead →</button>
        </div>
      )}
    </div>
  );
}