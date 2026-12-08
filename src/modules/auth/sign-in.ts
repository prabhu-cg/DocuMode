import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env/public";
import { AppError, parseInput } from "@/lib/errors";
import { logError } from "@/lib/errors/log";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const Email = z.string().trim().toLowerCase().pipe(z.email().max(320));

export async function sendSignInLink(input: unknown, clientIp: string): Promise<void> {
  const email = parseInput(z.object({ email: Email }), { email: input }).email;
  if (!isSupabaseConfigured()) {
    throw new AppError("internal", "Sign-in is not configured");
  }
  // Hashed so the rate-limit table holds no addresses.
  const hash = (value: string) => createHash("sha256").update(value).digest("hex");
  await enforceRateLimit("authAttempt", hash(email));
  await enforceRateLimit("authAttemptByIp", hash(clientIp));

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: new URL("/auth/callback", getPublicEnv().NEXT_PUBLIC_SITE_URL).toString(),
    },
  });
  if (!error) return;

  logError("auth.send_link_failed", { code: error.code, status: error.status });
  if (error.status === 429) {
    throw new AppError("rate_limited", "Too many emails were sent. Wait a while and try again.");
  }
  if (error.code === "email_address_not_authorized") {
    throw new AppError(
      "forbidden",
      "We cannot send email to that address yet. Only the project team can sign in for now.",
    );
  }
  throw new AppError("internal", "We could not send the email. Please try again.");
}
