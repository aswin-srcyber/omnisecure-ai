import { createFileRoute, Link } from "@tanstack/react-router";
import { Database, Brain, Search, Lightbulb, ShieldCheck, Lock, Users, FileSearch, ArrowRight, Mic } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Omnisecure AI — Your company already solved this" },
      { name: "description", content: "A private AI knowledge base that remembers past projects, decisions and fixes, and shows the right ones to the right person." },
      { property: "og:title", content: "Omnisecure AI — Your company already solved this" },
      { property: "og:description", content: "A private AI knowledge base that remembers past projects, decisions and fixes, and shows the right ones to the right person." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const cycle = [
  { icon: Database, t: "Capture", d: "Bring in project documents, issue reports, decisions and discussions — PDF, Word, Excel or text." },
  { icon: Brain, t: "Understand", d: "Each record is summarised and sorted into problems, decisions and solutions." },
  { icon: Search, t: "Retrieve", d: "Ask in plain language, by text or voice. Every answer cites the records it came from." },
  { icon: Lightbulb, t: "Discover", d: "Surface forgotten solutions from older projects that fit what you're working on now." },
];

const security = [
  { icon: Lock, t: "Strict company isolation", d: "Every company's data lives in its own boundary. No cross-company access, ever." },
  { icon: Users, t: "Role-based permissions", d: "Organisers decide who sees what. Protected projects stay visible only to approved people." },
  { icon: ShieldCheck, t: "Review before knowledge", d: "Third-party links and submissions are approved by an organiser before they count." },
  { icon: FileSearch, t: "Full audit trail", d: "Sensitive actions are logged and visible to organisers for accountability." },
];

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="bg-hero">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-16 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:pt-24">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Private AI knowledge management
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Your company already solved this. <span className="text-gradient">Find out where.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-muted-foreground">
                Omnisecure AI is a private knowledge base for one organisation. It remembers past projects, decisions and fixes — and shows the right ones to the right person.
              </p>
              <div id="get-started" className="mt-8 flex flex-wrap gap-3">
                <Link to="/auth" search={{ mode: "signup" }} onClick={() => sessionStorage.setItem("omni-mode", "organiser")} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90">
                  Register your company <ArrowRight className="h-4 w-4" />
                </Link>
                <Link to="/auth" search={{ mode: "signup" }} onClick={() => sessionStorage.setItem("omni-mode", "employee")} className="inline-flex items-center rounded-md border border-border bg-card/50 px-5 py-3 font-medium text-foreground hover:bg-secondary">
                  Join as an employee
                </Link>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">Every company's data is isolated. Employees only see what their permissions allow.</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-6 shadow-2xl shadow-primary/10" aria-label="Example question and answer">
              <div className="flex items-center gap-1.5 border-b border-border pb-4">
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="h-2.5 w-2.5 rounded-full bg-muted-foreground/40" />
                <span className="ml-3 text-xs text-muted-foreground">Omnisecure Assistant</span>
              </div>
              <div className="mt-5 space-y-4 text-sm">
                <div className="ml-auto max-w-[85%] rounded-lg bg-secondary px-4 py-3 text-foreground">
                  Have we hit connection pool timeouts before?
                </div>
                <div className="max-w-[92%] rounded-lg border border-primary/30 bg-primary/10 px-4 py-3 leading-relaxed text-foreground">
                  Yes. In <strong>Payments Migration 2024</strong>, Team A raised the pool size and added retries with backoff <span className="text-accent">[1]</span>. A decision to cap concurrent jobs came with it <span className="text-accent">[2]</span>.
                </div>
                <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
                  <span className="rounded border border-border px-2 py-1">[1] Database timeouts under load</span>
                  <span className="rounded border border-border px-2 py-1">[2] Migration decision log</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg border border-border px-3 py-2.5 text-muted-foreground">
                  <span className="flex-1">Ask anything about your projects…</span>
                  <Mic className="h-4 w-4 shrink-0" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">How it works</p>
          <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-foreground">One knowledge cycle, from first document to rediscovered fix.</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cycle.map(({ icon: Icon, t, d }, i) => (
              <div key={t} className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className="h-5 w-5" /></span>
                  <span className="text-xs font-medium text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-5 font-semibold text-foreground">{t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="security" className="scroll-mt-20 border-y border-border bg-card/40">
          <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-accent">Security first</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground">Built for confidential company knowledge.</h2>
              <p className="mt-4 text-muted-foreground">Access is granted by role and explicit permission. The AI only answers from records the person asking is allowed to see.</p>
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
              {security.map(({ icon: Icon, t, d }) => (
                <div key={t}>
                  <Icon className="h-5 w-5 text-primary" />
                  <h3 className="mt-3 font-semibold text-foreground">{t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-2xl border border-border bg-hero bg-card p-10 text-center sm:p-14">
            <h2 className="text-3xl font-bold tracking-tight text-foreground">Stop solving the same problem twice.</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">Give every team instant, permission-aware access to what your company already knows.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/auth" search={{ mode: "signup" }} className="rounded-md bg-primary px-5 py-3 font-medium text-primary-foreground hover:bg-primary/90">Register your company</Link>
              <Link to="/terms" className="rounded-md border border-border px-5 py-3 font-medium text-foreground hover:bg-secondary">Read the terms</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
