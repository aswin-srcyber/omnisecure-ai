import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Send, Loader2, Mic, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { askAssistant } from "@/lib/ai.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/chat")({
  head: () => ({
    meta: [
      { title: "AI Assistant — Omnisecure AI" },
      { name: "description", content: "Ask questions and get cited answers from your company's private records." },
      { property: "og:title", content: "AI Assistant — Omnisecure AI" },
      { property: "og:description", content: "Ask questions and get cited answers from your company's private records." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Chat,
});

type Msg = { role: "user" | "assistant"; content: string; sources?: { n: number; title: string; project: string | null }[] };

function Chat() {
  const ask = useServerFn(askAssistant);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  const send = useMutation({
    mutationFn: (question: string) => ask({ data: { question, history: msgs.slice(-8).map(({ role, content }) => ({ role, content: content.slice(0, 4000) })) } }),
    onSuccess: (r) => {
      if (r.error || !r.answer) { toast.error(r.error ?? "No answer"); return; }
      setMsgs((m) => [...m, { role: "assistant", content: r.answer!, sources: r.sources }]);
    },
    onError: () => toast.error("The assistant could not answer right now."),
  });

  function submit(text = input) {
    const q = text.trim();
    if (!q || send.isPending) return;
    setMsgs((m) => [...m, { role: "user", content: q }]);
    setInput("");
    send.mutate(q);
  }

  function voice() {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) { toast.error("Voice input isn't supported in this browser"); return; }
    const r = new Ctor();
    r.lang = "en-US";
    r.onresult = (e) => { const t = e.results[0]?.[0]?.transcript; if (t) submit(t); };
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">AI Assistant</h1>
      <p className="mt-1 text-sm text-muted-foreground">Answers come only from your company's records, with citations.</p>
      <div className="mt-6 flex-1 space-y-4 overflow-y-auto rounded-xl border border-border bg-card p-5">
        {!msgs.length && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <Sparkles className="h-8 w-8 text-primary" />
            <p className="mt-3 font-medium text-foreground">Ask anything about your projects</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {["Have we hit connection pool timeouts before?", "Summarise our recent decisions", "What problems are still open?"].map((s) => (
                <button key={s} onClick={() => submit(s)} className="rounded-full border border-border px-3 py-1.5 text-xs text-muted-foreground hover:border-primary/50 hover:text-foreground">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === "user" ? "ml-auto max-w-[85%] rounded-lg bg-secondary px-4 py-3 text-sm text-foreground" : "max-w-[90%] rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground"}>
            <p className="whitespace-pre-line leading-relaxed">{m.content}</p>
            {!!m.sources?.length && (
              <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-2">
                {m.sources.map((s) => <span key={s.n} className="rounded border border-border px-2 py-0.5 text-xs text-muted-foreground">[{s.n}] {s.title}</span>)}
              </div>
            )}
          </div>
        ))}
        {send.isPending && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Thinking…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="mt-4 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a question…" className="h-11 flex-1 rounded-md border border-input bg-background px-4 text-sm text-foreground outline-hidden focus:ring-2 focus:ring-ring" />
        <Button type="button" variant="outline" className="h-11" onClick={voice} aria-label="Voice input" disabled={listening}><Mic className={`h-4 w-4 ${listening ? "text-primary" : ""}`} /></Button>
        <Button type="submit" className="h-11" disabled={send.isPending || !input.trim()} aria-label="Send"><Send className="h-4 w-4" /></Button>
      </form>
    </div>
  );
}

interface SR { lang: string; start(): void; onresult: (e: { results: { [i: number]: { [j: number]: { transcript: string } } } }) => void; onend: () => void }