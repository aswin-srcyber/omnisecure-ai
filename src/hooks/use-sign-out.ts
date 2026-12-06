import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { lovable } from "@/integrations/lovable-client";

export function useSignOut() {
  const qc = useQueryClient();
  const router = useRouter();
  return async () => {
    const res = await lovable.auth.signOut({ callbackURL: "/" });
    if (res.error) {
      toast.error(res.error.message || "Could not sign out");
      return;
    }
    await qc.cancelQueries();
    qc.clear();
    await router.invalidate();
  };
}