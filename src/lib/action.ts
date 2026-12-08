import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { ActionState } from "@/lib/action-state";
import { AppError, toPublicError } from "@/lib/errors";
import { logError } from "@/lib/errors/log";

/** Wraps a server action: expected failures become messages, everything else is logged. */
export async function runAction(work: () => Promise<ActionState | void>): Promise<ActionState> {
  try {
    return (await work()) ?? {};
  } catch (error) {
    // redirect() and notFound() work by throwing; let Next.js have them.
    unstable_rethrow(error);
    if (!(error instanceof AppError) || error.code === "internal") {
      logError("action.failed", {
        error,
        cause: error instanceof Error ? error.cause : undefined,
      });
    }
    return { error: toPublicError(error).message };
  }
}
