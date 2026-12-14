import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { toPublicError } from "@/lib/errors";
import { requireUser } from "@/modules/auth";
import { EXPORT_FORMATS } from "@/modules/billing";
import { renderExport } from "@/modules/export";
import { exampleSnapshot } from "@/modules/example";

/** The example, as Markdown or JSON: the same files a real design system exports. Needs a sign-in; changes nothing. */
export async function GET(request: NextRequest) {
  const format = z.enum(EXPORT_FORMATS).safeParse(request.nextUrl.searchParams.get("format"));
  if (!format.success)
    return NextResponse.json({ error: "Choose markdown or json." }, { status: 400 });
  try {
    await requireUser();
    const file = renderExport(format.data, exampleSnapshot("published"));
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
    return NextResponse.json({ error: message }, { status });
  }
}
