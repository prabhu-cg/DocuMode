import { z } from "zod";
import { AppError } from "@/lib/errors";
import { requireDesignSystem } from "@/modules/auth";
import { createSupabaseImportStorage } from "@/modules/imports";
import { UPLOAD_LIMITS } from "@/lib/security/limits";

/**
 * Serves one image of a design system to its members. Assets live in a private bucket; only files
 * marked clean are served, with headers that stop a browser treating them as anything but images.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/app/design-systems/[id]/assets/[assetId]">,
) {
  const { id, assetId } = await ctx.params;
  try {
    const { supabase } = await requireDesignSystem(id, "viewer");
    if (!z.uuid().safeParse(assetId).success) throw new AppError("not_found", "Not found");
    const { data, error } = await supabase
      .from("assets")
      .select("storage_path, media_type, scan_status")
      .eq("id", assetId)
      .eq("design_system_id", id)
      .eq("scan_status", "clean")
      .maybeSingle();
    if (error || !data) throw new AppError("not_found", "Not found");
    const bytes = await createSupabaseImportStorage().download(
      "assets",
      data.storage_path,
      UPLOAD_LIMITS.assetFileBytes,
    );
    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": data.media_type,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    const status = error instanceof AppError && error.code !== "internal" ? error.status : 404;
    return new Response("Not found", { status: status === 401 ? 401 : 404 });
  }
}
