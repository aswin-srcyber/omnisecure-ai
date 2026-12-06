import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMembership } from "@/hooks/use-membership";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({
    meta: [
      { title: "Team — Omnisecure AI" },
      { name: "description", content: "Manage your company code, access requests, and team roles." },
      { property: "og:title", content: "Team — Omnisecure AI" },
      { property: "og:description", content: "Manage your company code, access requests, and team roles." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Team,
});

function Team() {
  const { data: me } = useMembership();
  const qc = useQueryClient();
  const isOrg = me?.role === "organiser";
  const { data: members = [] } = useQuery({
    queryKey: ["members"],
    queryFn: async () => (await supabase.from("memberships").select("user_id,full_name,email,role,status,employee_id,created_at").order("created_at")).data ?? [],
  });
  const rotate = useMutation({
    mutationFn: async () => { const { data, error } = await supabase.rpc("rotate_join_code"); if (error) throw error; return data; },
    onSuccess: (c) => { setShown(c); toast.success("New company code created"); qc.invalidateQueries({ queryKey: ["membership"] }); },
    onError: (e) => toast.error(e.message),
  });
  const setRole = useMutation({
    mutationFn: async (v: { user: string; role: "organiser" | "employee" }) => { const { error } = await supabase.rpc("set_member_role", { _user: v.user, _role: v.role }); if (error) throw error; },
    onSuccess: () => { toast.success("Role updated"); qc.invalidateQueries({ queryKey: ["members"] }); },
    onError: (e) => toast.error(e.message),
  });
  const [shown, setShown] = useState<string | null>(null);
  const review = useMutation({
    mutationFn: async (v: { user: string; ok: boolean }) => {
      const { data, error } = await supabase.rpc("review_member", { _user: v.user, _approve: v.ok });
      if (error) throw error;
      return { ok: v.ok, id: data };
    },
    onSuccess: (r) => { toast.success(r.ok ? `Approved — employee ID ${r.id}` : "Request rejected"); qc.invalidateQueries({ queryKey: ["members"] }); },
    onError: (e) => toast.error(e.message),
  });
  const pending = members.filter((m) => m.status === "pending");
  const approved = members.filter((m) => m.status === "approved");

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">Team</h1>
      <p className="mt-1 text-sm text-muted-foreground">{me?.companies?.name}</p>
      {isOrg && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
          <div>
            <p className="text-sm text-muted-foreground">Company code — stored scrambled for security. Last changed {me?.companies?.code_rotated_at ? new Date(me.companies.code_rotated_at).toLocaleDateString() : "—"}; change it at least yearly.</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-widest text-foreground">{shown ?? "••••••••••••"}</p>
            {shown && <p className="text-xs text-primary">Copy it now — it won't be shown again.</p>}
          </div>
          <div className="flex gap-2">
            {shown && <Button variant="outline" onClick={() => { navigator.clipboard.writeText(shown); toast.success("Copied"); }}><Copy className="h-4 w-4" /> Copy</Button>}
            <Button variant="outline" disabled={rotate.isPending} onClick={() => confirm("Create a new code? The old one stops working.") && rotate.mutate()}><RefreshCw className="h-4 w-4" /> New code</Button>
          </div>
        </div>
      )}
      {isOrg && pending.length > 0 && (
        <div className="mt-6 rounded-xl border border-primary/40 bg-card">
          <p className="border-b border-border px-5 py-3 text-sm font-semibold text-foreground">Access requests ({pending.length})</p>
          {pending.map((m) => (
            <div key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 last:border-0">
              <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{m.full_name || "—"}</p><p className="truncate text-xs text-muted-foreground">{m.email}</p></div>
              <div className="flex gap-2">
                <Button size="sm" disabled={review.isPending} onClick={() => review.mutate({ user: m.user_id, ok: true })}>Approve</Button>
                <Button size="sm" variant="outline" disabled={review.isPending} onClick={() => review.mutate({ user: m.user_id, ok: false })}>Reject</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6 divide-y divide-border rounded-xl border border-border bg-card">
        {approved.map((m) => (
          <div key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{m.full_name || "—"}</p><p className="truncate text-xs text-muted-foreground">{m.employee_id} · {m.email}</p></div>
            {isOrg && m.user_id !== me?.user_id ? (
              <select value={m.role} onChange={(e) => setRole.mutate({ user: m.user_id, role: e.target.value as "organiser" | "employee" })}
                className="rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground">
                <option value="employee">Employee</option><option value="organiser">Organiser</option>
              </select>
            ) : (
              <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">{m.role === "organiser" ? "Organiser" : "Employee"}{m.user_id === me?.user_id ? " (you)" : ""}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}