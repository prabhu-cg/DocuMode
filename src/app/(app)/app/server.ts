import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Db } from "@/lib/db";
import { createSupabaseImportStorage, type ImportDeps } from "@/modules/imports";

/** The caller's client plus the privileged pieces imports need. Authorise before calling. */
export function importDeps(db: Db): ImportDeps {
  const admin = createSupabaseAdminClient();
  return { db, admin, storage: createSupabaseImportStorage(admin) };
}
