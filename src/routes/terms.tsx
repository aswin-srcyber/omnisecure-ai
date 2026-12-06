import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and Conditions — Omnisecure AI" },
      { name: "description", content: "Usage, confidentiality and data access terms for Omnisecure AI." },
      { property: "og:title", content: "Terms and Conditions — Omnisecure AI" },
      { property: "og:description", content: "Usage, confidentiality and data access terms for Omnisecure AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Terms,
});

const TERMS = [
  ["Company usage agreement", "The company owner is responsible for who is invited, for keeping the company code secret, and for rotating it at least yearly. Content uploaded must be content the company is entitled to store."],
  ["Employee usage agreement", "Employees use the platform only for their employer's work, search only records they are authorised to see, and submit accurate information for review. Employees may not approve their own submissions."],
  ["Data confidentiality", "All company records are confidential and isolated to that company. Do not copy, export or share protected records outside the company without written permission."],
  ["Acceptable use", "No attempts to bypass permissions, probe other companies' data, upload malware, or use the AI to reveal restricted material."],
  ["Third-party content", "External links and documents are not company knowledge until an organiser approves them. The submitting user is responsible for their lawful use and for stating the source."],
  ["Data access and permissions", "Access is granted by role and by explicit permission. Protected projects are visible only to people an organiser has permitted. Sensitive actions are recorded in audit logs visible to organisers."],
  ["Company-specific privacy policy", "Each company may add its own privacy policy. Where it conflicts with these terms, the stricter protection applies. AI answers are generated from company records and may be sent to the configured AI provider to be processed."],
];

function Terms() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-6 py-16">
        <Link to="/" className="text-sm text-primary hover:underline">← Back to home</Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-foreground">Terms and Conditions</h1>
        <p className="mt-2 text-sm text-muted-foreground">Version 2026-01</p>
        <div className="mt-10 space-y-4">
          {TERMS.map(([t, d], i) => (
            <section key={t} className="rounded-xl border border-border bg-card p-6">
              <h2 className="font-semibold text-foreground">{i + 1}. {t}</h2>
              <p className="mt-2 leading-relaxed text-muted-foreground">{d}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}