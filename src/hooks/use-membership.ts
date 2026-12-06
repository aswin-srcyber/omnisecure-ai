import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";

export const membershipQuery = queryOptions({
  queryKey: ["membership"],
  queryFn: async () => {
    const res = await lovable.auth.getSession();
    if (res.error || !res.data?.user) return null;
    const { data, error } = await supabase
      .from("memberships")
      .select("user_id, role, status, employee_id, full_name, email, company_id, companies(name, code_rotated_at)")
      .eq("user_id", res.data.user.id)
      .maybeSingle();
    if (error) throw error;
    return data;
  },
});

export function useMembership() {
  return useQuery(membershipQuery);
}