import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, Sparkles, Trash2, Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMembership } from "@/hooks/use-membership";
import { useDocuments } from "@/hooks/use-documents";
import { summarizeDocument } from "@/lib/ai.functions";
import { extractText, ACCEPTED } from "@/lib/extract-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/_authenticated/knowledge")({
  head: () => ({
    meta: [
      { title: "Knowledge — Omnisecure AI" },
      { name: "description", content: "Upload and summarise company documents, decisions, and fixes." },
      { property: "og:title", content: "Knowledge — Omnisecure AI" },
      { property: "og:description", content: "Upload and summarise company documents, decisions, and fixes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Knowledge,
});

function Knowledge() {
  const { data: me } = useMembership();
  const { data: docs = [], isLoading } = useDocuments();
  const qc = useQueryClient();
  const summarize = useServerFn(summarizeDocument);
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [project, setProject] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [summarizing, setSummarizing] = useState<string | null>(null);

  const runSummary = async (id: string) => {
    setSummarizing(id);
    const r = await summarize({ data: { id } });
    setSummarizing(null);
    if (r.error) toast.error(r.error);
    qc.invalidateQueries({ queryKey: ["documents"] });
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!me) throw new Error("No company");
      let text = content;
      let file_path: string | null = null;
      if (file) {
        text = (text ? text + "\n\n" : "") + (await extractText(file));
        file_path = `${me.company_id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const up = await supabase.storage.from("documents").upload(file_path, file);
        if (up.error) throw up.error;
      }
      if (!text.trim()) throw new Error("Add some text or a readable file");
      const { data, error } = await supabase.from("documents")
        .insert({ company_id: me.company_id, title: title.trim() || file?.name || "Untitled", project: project.trim() || null, content: text, file_path, created_by: me.user_id })
        .select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: (id) => {
      toast.success("Document saved");
      setTitle(""); setProject(""); setContent(""); setFile(null);
      if (fileRef.current) fileRef.current.value = "";
      qc.invalidateQueries({ queryKey: ["documents"] });
      runSummary(id);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Upload failed"),
  });

  const remove = useMutation({
    mutationFn: async (d: { id: string; file_path: string | null }) => {
      if (d.file_path) await supabase.storage.from("documents").remove([d.file_path]);
      const { error } = await supabase.from("documents").delete().eq("id", d.id);
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["documents"] }); },
    onError: () => toast.error("You can only delete your own documents"),
  });

  async function download(path: string) {
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(path, 60);
    if (error) { toast.error("Could not open file"); return; }
    window.open(data.signedUrl, "_blank");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Knowledge</h1>
      <p className="mt-1 text-sm text-muted-foreground">Capture documents, decisions and fixes. Each one gets an AI summary.</p>
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="mt-6 space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2"><Label htmlFor="t">Title</Label><Input id="t" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Database timeouts under load" /></div>
          <div className="space-y-2"><Label htmlFor="p">Project</Label><Input id="p" value={project} onChange={(e) => setProject(e.target.value)} placeholder="Payments Migration 2024" /></div>
        </div>
        <div className="space-y-2"><Label htmlFor="c">Notes or text</Label><Textarea id="c" rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste a report, decision log or discussion…" /></div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-4 py-2 text-sm text-muted-foreground hover:border-primary/50 hover:text-foreground">
            <Upload className="h-4 w-4" /> {file ? file.name : "Attach PDF, Word or text file"}
            <input ref={fileRef} type="file" accept={ACCEPTED} className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </label>
          <Button type="submit" disabled={save.isPending}>{save.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Saving…</> : "Save document"}</Button>
        </div>
      </form>

      <div className="mt-8 space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!isLoading && !docs.length && <p className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">No documents yet.</p>}
        {docs.map((d) => (
          <article key={d.id} className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-semibold text-foreground">{d.title}</h3>
                <p className="text-xs text-muted-foreground">{d.project || "No project"} · {new Date(d.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {d.file_path && <Button size="sm" variant="ghost" onClick={() => download(d.file_path!)} aria-label="Download file"><Download className="h-4 w-4" /></Button>}
                <Button size="sm" variant="ghost" disabled={summarizing === d.id} onClick={() => runSummary(d.id)} aria-label="Summarise">
                  {summarizing === d.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                </Button>
                {(d.created_by === me?.user_id || me?.role === "organiser") && (
                  <Button size="sm" variant="ghost" onClick={() => confirm("Delete this document?") && remove.mutate(d)} aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>
                )}
              </div>
            </div>
            {d.summary ? (
              <p className="mt-3 whitespace-pre-line rounded-lg bg-primary/10 p-3 text-sm text-foreground">{d.summary}</p>
            ) : summarizing === d.id ? (
              <p className="mt-3 text-sm text-muted-foreground">Writing summary…</p>
            ) : (
              <p className="mt-3 line-clamp-3 text-sm text-muted-foreground">{d.content}</p>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}