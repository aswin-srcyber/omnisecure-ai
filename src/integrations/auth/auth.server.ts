// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createHmac } from "node:crypto";

import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

// Session cookies are signed with LOVABLE_AUTH_SECRET. When it is not configured
// on the host (e.g. Netlify), derive a stable secret from the OAuth client secret
// so sign-in keeps working. Setting LOVABLE_AUTH_SECRET always takes precedence.
function resolveSessionSecret(): string | undefined {
  if (process.env['LOVABLE_AUTH_SECRET']) return process.env['LOVABLE_AUTH_SECRET'];
  const clientSecret = process.env['LOVABLE_AUTH_CLIENT_SECRET'];
  if (!clientSecret) return undefined;
  return createHmac("sha256", clientSecret).update("lovable-auth-session-secret").digest("hex");
}

export function getAuth(): AuthServer {
  if (!instance) {
    const secret = resolveSessionSecret();
    instance = createAuthServer({
      setup: AUTH_SETUP,
      ...(secret ? { secret } : {}),
      trustRequestOrigin: true,
      errorURL: "/auth",
    });
  }
  return instance;
}
