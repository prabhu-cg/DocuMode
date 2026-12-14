import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hasPublicStore } from "../../load";
import { UPLOAD_LIMITS } from "@/lib/security/limits";
import { createSupabaseImportStorage } from "@/modules/imports";
import { getPublicAssetPath, getPublicSite } from "@/modules/publishing";

/** An image that a published page shows. Anything the publication does not reference is a 404. */
export async function GET(_request: Request, ctx: RouteContext<"/d/[site]/assets/[assetId]">) {
  const { site, assetId } = await ctx.params;
  if (!hasPublicStore()) return new Response("Not found", { status: 404 });
  const admin = createSupabaseAdminClient();
  const found = await getPublicSite(admin, site);
  const asset = found ? await getPublicAssetPath(admin, found, assetId) : null;
  if (!asset) return new Response("Not found", { status: 404 });
  try {
    const bytes = await createSupabaseImportStorage(admin).download(
      "assets",
      asset.path,
      UPLOAD_LIMITS.assetFileBytes,
    );
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": asset.mediaType,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
