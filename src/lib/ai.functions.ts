import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { streamResponse, GatewayError } from "@lovable.dev/ai-gateway";

async function runModel(instructions: string, input: string): Promise<string> {
  const stream = await streamResponse({ model: "openai/gpt-6.1-sol", instructions, input });
  let out = "";
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") out += ev.delta;
  }
  return out.trim();
}

function friendly(e: unknown): string {
  if (e instanceof GatewayError) {
    console.error("AI gateway error", e.code, e.httpStatus);
    if (e.httpStatus === 429) return "The assistant is busy right now. Please try again in a moment.";
    if (e.httpStatus === 402) return "AI credits have run out for this workspace.";
  } else console.error(e);
  return "The assistant could not answer right now. Please try again.";
}

export const summarizeDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: doc, error } = await context.supabase.from("documents").select("id,title,content").eq("id", data.id).single();
    if (error || !doc) return { summary: null, error: "Document not found" };
    if (!doc.content.trim()) return { summary: null, error: "Document has no readable text" };
    try {
      const summary = await runModel(
        "You summarise company knowledge records. Reply in plain text with up to 4 short lines: 'Summary:', 'Problems:', 'Decisions:', 'Solutions:'. Write 'None' when a part is missing.",
        `Title: ${doc.title}\n\n${doc.content.slice(0, 24000)}`,
      );
      await context.supabase.from("documents").update({ summary }).eq("id", doc.id);
      return { summary, error: null };
    } catch (e) {
      return { summary: null, error: friendly(e) };
    }
  });

const STOP = new Set(["the","a","an","and","or","of","to","in","on","for","we","have","has","did","do","is","are","was","what","how","why","when","with","before","our","any","this","that","it","about"]);

export const askAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      question: z.string().trim().min(1).max(2000),
      history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(10),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const words = data.question.toLowerCase().match(/[a-z0-9]{3,}/g)?.filter((w) => !STOP.has(w)).slice(0, 8) ?? [];
    let q = context.supabase.from("documents").select("id,title,project,content,summary").limit(6);
    if (words.length) q = q.or(words.flatMap((w) => [`title.ilike.%${w}%`, `content.ilike.%${w}%`]).join(","));
    let { data: docs } = await q;
    if (!docs?.length) docs = (await context.supabase.from("documents").select("id,title,project,content,summary").order("created_at", { ascending: false }).limit(4)).data ?? [];
    const sources = docs.map((d, i) => ({ n: i + 1, id: d.id, title: d.title, project: d.project }));
    const ctx = docs.map((d, i) => `[${i + 1}] ${d.title}${d.project ? ` (project: ${d.project})` : ""}\n${(d.summary ?? "")}\n${d.content.slice(0, 3000)}`).join("\n\n---\n\n");
    const { data: st } = await context.supabase.from("user_settings").select("prefs").eq("user_id", context.userId).maybeSingle();
    const prefs = (st?.prefs ?? {}) as { memoryEnabled?: boolean; memories?: string[]; tone?: string; language?: string };
    const memory = prefs.memoryEnabled !== false && prefs.memories?.length ? `About the person asking:\n- ${prefs.memories.slice(0, 20).join("\n- ")}\n\n` : "";
    const style = `${prefs.tone === "detailed" ? "Give thorough, detailed answers." : "Be concise."}${prefs.language && prefs.language !== "en" ? ` Reply in the language with code "${prefs.language}".` : ""}`;
    const convo = data.history.map((m) => `${m.role === "user" ? "Employee" : "Assistant"}: ${m.content}`).join("\n");
    try {
      const answer = await runModel(
        "You are Omnisecure AI, a private company knowledge assistant. Answer ONLY from the numbered company records provided. Cite records inline like [1]. If the records do not contain the answer, say so plainly and suggest what to upload. " + style,
        `${memory}Company records:\n${ctx || "(no records yet)"}\n\n${convo ? `Conversation so far:\n${convo}\n\n` : ""}Question: ${data.question}`,
      );
      return { answer, sources, error: null };
    } catch (e) {
      return { answer: null, sources: [], error: friendly(e) };
    }
  });