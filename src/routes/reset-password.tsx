import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Omnisecure AI" },
      { name: "description", content: "Manage your Omnisecure AI account password." },
      { property: "og:title", content: "Set a new password — Omnisecure AI" },
      { property: "og:description", content: "Manage your Omnisecure AI account password." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});

function Reset() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-8">
        <h1 className="text-xl font-bold text-foreground">Set a new password</h1>
        <p className="text-sm text-muted-foreground">
          Passwords and account recovery are managed on your hosted account page.
        </p>
        <Button
          className="w-full"
          onClick={() => {
            const { error } = lovable.auth.openAccount({ locale: "en" });
            if (error) toast.error(error.message || "Account page unavailable");
          }}
        >
          Open account settings
        </Button>
        <div className="text-center">
          <Link to="/auth" className="text-sm text-primary hover:underline">Back to sign in</Link>
        </div>
      </div>
    </div>
  );
}