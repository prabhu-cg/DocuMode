import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireUser, safeRedirectPath } from "@/modules/auth";
import { ACTIVE_WORKSPACE_COOKIE, resolveActiveWorkspace } from "@/modules/workspaces";

/**
 * Makes a workspace the current one, then continues. The cookie is only a preference: pages
 * still check membership, so a forged value just falls back to the person's first workspace.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/app/switch/[slug]">) {
  const { slug } = await ctx.params;
  const to = safeRedirectPath(request.nextUrl.searchParams.get("to"), "/app");
  let user;
  try {
    user = await requireUser();
  } catch {
    return NextResponse.redirect(
      new URL(`/sign-in?next=${encodeURIComponent(request.nextUrl.pathname)}`, request.url),
    );
  }
  const { all } = await resolveActiveWorkspace(user.supabase, user.user.id, null);
  const target = all.find((w) => w.slug === slug && z.string().max(60).safeParse(slug).success);
  const response = NextResponse.redirect(new URL(target ? to : "/app", request.url));
  if (target) {
    response.cookies.set(ACTIVE_WORKSPACE_COOKIE, target.slug, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 365,
      path: "/",
    });
  }
  return response;
}
