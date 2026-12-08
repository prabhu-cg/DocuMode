import "server-only";
import { AppError } from "@/lib/errors";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Fixed-window budgets. Keys are `<action>:<user or workspace id>`. */
export const RATE_LIMITS = {
  authAttempt: { limit: 5, windowSeconds: 900 },
  authAttemptByIp: { limit: 20, windowSeconds: 900 },
  invite: { limit: 30, windowSeconds: 3_600 },
  upload: { limit: 20, windowSeconds: 3_600 },
  importStart: { limit: 10, windowSeconds: 3_600 },
  waitlist: { limit: 5, windowSeconds: 3_600 },
  contact: { limit: 3, windowSeconds: 3_600 },
  contactByIp: { limit: 8, windowSeconds: 3_600 },
  contactIssue: { limit: 20, windowSeconds: 86_400 },
  export: { limit: 30, windowSeconds: 3_600 },
} as const;

export type RateLimitAction = keyof typeof RATE_LIMITS;

/** Counted in Postgres so the limit holds across serverless instances. Fails closed. */
export async function enforceRateLimit(action: RateLimitAction, subject: string): Promise<void> {
  const { limit, windowSeconds } = RATE_LIMITS[action];
  const { data, error } = await createSupabaseAdminClient().rpc("consume_rate_limit", {
    p_key: `${action}:${subject}`,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new AppError("internal", "Could not check the rate limit", { cause: error });
  if (data !== true) throw new AppError("rate_limited", "Too many requests. Try again later.");
}
