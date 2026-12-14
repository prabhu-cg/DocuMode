import "server-only";
import { isSupabaseConfigured } from "@/lib/env/public";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getPublicSite } from "@/modules/publishing";

/** Whether this deployment has a database to look in. Without one, nothing can have been published. */
export const hasPublicStore = () =>
  isSupabaseConfigured() && Boolean(process.env.SUPABASE_SECRET_KEY);

/** A published site by its public address, or null: a 404, never a server error, when there is none. */
export async function loadPublicSite(site: string) {
  if (!hasPublicStore()) return null;
  return getPublicSite(createSupabaseAdminClient(), site);
}
