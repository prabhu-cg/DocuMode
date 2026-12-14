import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/env/public";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasAtLeast, WorkspaceRole } from "@/modules/workspaces";

/** Verified once per request. getUser() asks the auth server; never trust getSession(). */
const currentUser = cache(async () => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  return error || !data.user ? null : { user: data.user, supabase };
});

export async function getCurrentUser() {
  return (await currentUser())?.user ?? null;
}

/** For server actions and route handlers. */
export async function requireUser() {
  const current = await currentUser();
  if (!current) throw new AppError("unauthenticated", "Please sign in");
  return current;
}

/** For pages: sends a signed-out visitor to sign in, then back. */
export async function requirePageUser(returnTo: string) {
  const current = await currentUser();
  if (!current) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return current;
}

/**
 * Resolves a workspace and checks the caller's role. Required before any service-role work,
 * since that bypasses RLS. Non-members get "not found" so workspaces cannot be probed.
 */
export async function requireWorkspace(slug: string, required: WorkspaceRole) {
  const { user, supabase } = await requireUser();
  const notFound = new AppError("not_found", "Workspace not found");
  if (!z.string().max(60).safeParse(slug).success) throw notFound;

  const workspace = await supabase
    .from("workspaces")
    .select("id, name, slug")
    .eq("slug", slug)
    .maybeSingle();
  if (workspace.error) throw new AppError("internal", "Could not check access");
  if (!workspace.data) throw notFound;

  const membership = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspace.data.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership.error) throw new AppError("internal", "Could not check access");
  if (!membership.data) throw notFound;

  const role = WorkspaceRole.parse(membership.data.role);
  if (!hasAtLeast(role, required)) {
    throw new AppError("forbidden", "You do not have permission to do this");
  }
  return { user, supabase, workspace: workspace.data, role };
}

const DESIGN_SYSTEM_COLUMNS = "id, name, slug, description, template, workspace_id, updated_at";

/**
 * Resolves a design system by id and checks the caller's role in its workspace. The id comes from
 * a URL or a bound argument, so it is untrusted: Row Level Security only returns systems the
 * caller can see, and a non-member gets "not found" so ids cannot be probed.
 */
export const requireDesignSystem = cache(async (id: string, required: WorkspaceRole) => {
  const { user, supabase } = await requireUser();
  const notFound = new AppError("not_found", "Design system not found");
  if (!z.uuid().safeParse(id).success) throw notFound;

  const system = await supabase
    .from("design_systems")
    .select(DESIGN_SYSTEM_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (system.error) throw new AppError("internal", "Could not check access");
  if (!system.data) throw notFound;

  const [workspace, membership] = await Promise.all([
    supabase
      .from("workspaces")
      .select("id, name, slug")
      .eq("id", system.data.workspace_id)
      .maybeSingle(),
    supabase
      .from("workspace_members")
      .select("role")
      .eq("workspace_id", system.data.workspace_id)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (workspace.error || membership.error) throw new AppError("internal", "Could not check access");
  if (!workspace.data || !membership.data) throw notFound;

  const role = WorkspaceRole.parse(membership.data.role);
  if (!hasAtLeast(role, required)) {
    throw new AppError("forbidden", "You do not have permission to do this");
  }
  return { user, supabase, designSystem: system.data, workspace: workspace.data, role };
});
