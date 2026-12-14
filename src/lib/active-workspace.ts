import "server-only";
import { cookies } from "next/headers";
import { ACTIVE_WORKSPACE_COOKIE } from "@/modules/workspaces";

/**
 * Remembers which workspace a person is working in. Only a preference: every page still checks
 * membership, so a forged value just falls back to their first workspace.
 */
export async function rememberWorkspace(slug: string): Promise<void> {
  (await cookies()).set(ACTIVE_WORKSPACE_COOKIE, slug, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
}
