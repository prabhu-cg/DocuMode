import type { SupabaseClient } from "@supabase/supabase-js";
import { AppError } from "@/lib/errors";
import type { Database } from "@/lib/supabase/database.types";

export type Db = SupabaseClient<Database>;

/** Turns a database error into one that is safe to show. */
export function dbError(
  error: { code?: string; message: string },
  conflict = "That already exists",
) {
  const options = { cause: error };
  if (error.code === "23505") return new AppError("conflict", conflict, options);
  if (error.code === "42501") {
    return new AppError("forbidden", "You do not have permission to do this", options);
  }
  if (error.message.includes("at least one owner")) {
    return new AppError("conflict", "A workspace must keep at least one owner", options);
  }
  return new AppError("internal", "Something went wrong. Please try again.", options);
}

/** Row Level Security turns a forbidden update or delete into "no rows", not an error. */
export function assertAffected(rows: unknown[] | null): void {
  if (!rows || rows.length === 0) {
    throw new AppError("forbidden", "You do not have permission to do this");
  }
}
