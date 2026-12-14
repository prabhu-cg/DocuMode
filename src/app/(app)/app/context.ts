import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { AppError } from "@/lib/errors";
import { requireDesignSystem, requirePageUser } from "@/modules/auth";
import {
  ACTIVE_WORKSPACE_COOKIE,
  resolveActiveWorkspace,
  type WorkspaceRole,
} from "@/modules/workspaces";

/** The signed-in person and the workspace they are working in. Sends signed-out visitors to sign in. */
export async function loadApp(returnTo: string) {
  const { user, supabase } = await requirePageUser(returnTo);
  const preferred = (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value;
  const { all, active } = await resolveActiveWorkspace(supabase, user.id, preferred);
  return { user, supabase, workspaces: all, workspace: active };
}

/** Like loadApp, but a person with no workspace is taken to onboarding. */
export async function loadWorkspaceApp(returnTo: string) {
  const app = await loadApp(returnTo);
  if (!app.workspace) redirect("/app");
  return { ...app, workspace: app.workspace };
}

/** Page-level access to one design system: sign-in redirect, then membership, else 404. */
export async function loadDesignSystem(
  id: string,
  returnPath: string,
  required: WorkspaceRole = "viewer",
) {
  await requirePageUser(returnPath);
  try {
    return await requireDesignSystem(id, required);
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }
}
