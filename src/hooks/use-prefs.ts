import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable-client";
import type { Json } from "@/integrations/supabase/types";

export type Prefs = {
  displayName?: string;
  tone?: "concise" | "detailed";
  memoryEnabled?: boolean;
  memories?: string[];
  reminders?: { id: string; title: string; at: string }[];
  notifications?: { approvals?: boolean; uploads?: boolean; weekly?: boolean };
  theme?: "dark" | "light" | "system";
  language?: string;
  privacy?: { searchHistory?: boolean; shareUsage?: boolean };
};

export const DEFAULT_PREFS: Prefs = {
  tone: "concise", memoryEnabled: true, memories: [], reminders: [],
  notifications: { approvals: true, uploads: true, weekly: false },
  theme: "dark", language: "en", privacy: { searchHistory: true, shareUsage: false },
};

export function applyTheme(theme: Prefs["theme"]) {
  if (typeof document === "undefined") return;
  const light = theme === "light" || (theme === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.classList.toggle("light", light);
  localStorage.setItem("omni-theme", theme ?? "dark");
}

export function usePrefs() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["prefs"],
    queryFn: async () => {
      const res = await lovable.auth.getSession();
      if (res.error || !res.data?.user) return DEFAULT_PREFS;
      const { data } = await supabase.from("user_settings").select("prefs").eq("user_id", res.data.user.id).maybeSingle();
      return { ...DEFAULT_PREFS, ...((data?.prefs as Prefs | null) ?? {}) };
    },
  });
  const save = useMutation({
    mutationFn: async (patch: Partial<Prefs>) => {
      const res = await lovable.auth.getSession();
      if (res.error || !res.data?.user) throw new Error("Not signed in");
      const next = { ...(q.data ?? DEFAULT_PREFS), ...patch };
      const { error } = await supabase.from("user_settings").upsert({ user_id: res.data.user.id, prefs: next as unknown as NonNullable<Json>, updated_at: new Date().toISOString() });
      if (error) throw error;
      return next;
    },
    onSuccess: (next) => qc.setQueryData(["prefs"], next),
  });
  return { prefs: q.data ?? DEFAULT_PREFS, isLoading: q.isLoading, save };
}