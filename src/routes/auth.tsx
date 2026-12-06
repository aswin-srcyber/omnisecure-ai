import { createFileRoute, Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Building2, UserRound } from "lucide-react";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png.asset.json";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): { mode?: "signin" | "signup"; error?: string; error_description?: string } => ({
    ...(s["mode"] === "signup" ? { mode: "signup" as const } : {}),
    ...(typeof s["error"] === "string" && s["error"] ? { error: s["error"] } : {}),
    ...(typeof s["error_description"] === "string" && s["error_description"] ? { error_description: s["error_description"] } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Omnisecure AI" },
      { name: "description", content: "Sign in to your company's private knowledge base." },
      { property: "og:title", content: "Sign in — Omnisecure AI" },
      { property: "og:description", content: "Sign in to your company's private knowledge base." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function GoogleG() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const { mode: initial, error, error_description } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const { data: session } = lovable.auth.useSession();
  const [mode, setMode] = useState<"signin" | "signup">(initial ?? "signin");
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState<"organiser" | "employee">("organiser");

  useEffect(() => {
    const v = sessionStorage.getItem("omni-mode");
    if (v === "employee") setWho("employee");
  }, []);

  useEffect(() => {
    if (session?.user) navigate({ to: "/dashboard", replace: true });
  }, [session?.user, navigate]);

  const pickWho = (v: "organiser" | "employee") => {
    setWho(v);
    sessionStorage.setItem("omni-mode", v);
  };

  const startSignIn = async (loginMethod?: "google") => {
    setBusy(true);
    const res = await lovable.auth.signIn({
      ...(loginMethod ? { loginMethod } : {}),
      callbackURL: "/dashboard",
      errorCallbackURL: "/auth",
      locale: "en",
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message || "Sign-in did not complete");
      return;
    }
    await router.invalidate();
    navigate({ to: "/dashboard" });
  };

  const startSignUp = async () => {
    setBusy(true);
    const res = await lovable.auth.signUp({
      callbackURL: "/dashboard",
      errorCallbackURL: "/auth",
      locale: "en",
    });
    setBusy(false);
    if (res.error) {
      toast.error(res.error.message || "Could not create account");
      return;
    }
    await router.invalidate();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-hero bg-card p-12 lg:flex">
        <Link to="/" className="flex items-center gap-2 font-semibold text-foreground">
          <img src={logo.url} alt="" className="h-5 w-auto" /> Omnisecure AI
        </Link>
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Your company's memory, private and searchable.</h2>
          <p className="mt-3 max-w-md text-muted-foreground">Every company's data is isolated. Employees only see what their company shares.</p>
        </div>
        <p className="text-xs text-muted-foreground">© Omnisecure AI</p>
      </div>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div role="tablist" aria-label="Sign-in mode" className="mb-8 grid grid-cols-2 gap-1 rounded-lg border border-border bg-card p-1">
            {([["organiser", "Organiser", Building2], ["employee", "Employee", UserRound]] as const).map(([v, label, Icon]) => (
              <button key={v} role="tab" aria-selected={who === v} type="button" onClick={() => pickWho(v)}
                className={`flex items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${who === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {mode === "signup" ? "Create your account" : "Welcome back"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {who === "organiser"
              ? (mode === "signup" ? "Create your account, then register your company." : "Sign in to manage your company's knowledge.")
              : (mode === "signup" ? "Create your account, then request access with your company code." : "Sign in to your employee workspace.")}
          </p>

          {error && (
            <div className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-foreground">
              <p className="font-medium">Sign-in did not complete.</p>
              {error_description && <p className="mt-1 text-muted-foreground">{error_description}</p>}
              <Button type="button" size="sm" variant="outline" className="mt-3" disabled={busy} onClick={() => startSignIn()}>
                Try signing in again
              </Button>
            </div>
          )}

          <div className="mt-8 space-y-3">
            <button type="button" disabled={busy} onClick={() => startSignIn("google")}
              className="flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-50">
              <GoogleG /> Continue with Google
            </button>
            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
            {mode === "signup" ? (
              <Button type="button" className="w-full" disabled={busy} onClick={() => startSignUp()}>
                {busy ? "Please wait…" : "Create account with email"}
              </Button>
            ) : (
              <Button type="button" className="w-full" disabled={busy} onClick={() => startSignIn()}>
                {busy ? "Please wait…" : "Sign in with email"}
              </Button>
            )}
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {mode === "signin" ? (
              <>New here? <button type="button" onClick={() => setMode("signup")} className="text-primary hover:underline">Create an account</button></>
            ) : (
              <>Already have an account? <button type="button" onClick={() => setMode("signin")} className="text-primary hover:underline">Sign in</button></>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}