import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { toPublicError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { recordAuditEvent } from "@/modules/audit";
import { requireDesignSystem } from "@/modules/auth";
import { assertCanExport, EXPORT_FORMATS, getEntitlements } from "@/modules/billing";
import { renderExport } from "@/modules/export";
import { buildSnapshot } from "@/modules/publishing";

/** Downloads the documentation as Markdown or JSON. Any member may export; the plan decides which formats. */
export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/app/design-systems/[id]/documentation/export">,
) {
  const { id } = await ctx.params;
  const format = z.enum(EXPORT_FORMATS).safeParse(request.nextUrl.searchParams.get("format"));
  if (!format.success)
    return NextResponse.json({ error: "Choose markdown or json." }, { status: 400 });
  try {
    const { supabase, user, workspace } = await requireDesignSystem(id, "viewer");
    assertCanExport(await getEntitlements(supabase, workspace.id), format.data);
    await enforceRateLimit("export", user.id);
    const snapshot = await buildSnapshot(supabase, id, {
      includeSuggestions: false,
      branding: true,
    });
    const file = renderExport(format.data, snapshot);
    await recordAuditEvent({
      workspaceId: workspace.id,
      actorId: user.id,
      action: "documentation.exported",
      entityType: "design_system",
      entityId: id,
      metadata: { format: format.data },
    });
    return new Response(file.body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    const { status, message } = toPublicError(error);
    return NextResponse.json({ error: message }, { status: status === 404 ? 404 : status });
  }
}
