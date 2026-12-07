import "server-only";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasAtLeast, WorkspaceRole } from "@/modules/workspaces";

/** Call at the top of every server action, route handler and protected page. */
export async function requireUser() {
  const supabase = await createSupabaseServerClient();
  // getUser() verifies with the auth server; never trust getSession() for authorisation.
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) throw new AppError("unauthenticated", "Please sign in");
  return { user: data.user, supabase };
}

/** Required before any service-role work on a workspace, since that bypasses RLS. */
export async function requireWorkspaceRole(workspaceId: string, required: WorkspaceRole) {
  const { user, supabase } = await requireUser();
  const notFound = new AppError("not_found", "Workspace not found");
  if (!z.uuid().safeParse(workspaceId).success) throw notFound;

  const { data, error } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) throw new AppError("internal", "Could not check access", { cause: error });
  // Non-members get "not found" so workspace ids cannot be probed.
  if (!data) throw notFound;

  const role = WorkspaceRole.parse(data.role);
  if (!hasAtLeast(role, required)) {
    throw new AppError("forbidden", "You do not have permission to do this");
  }
  return { user, supabase, role };
}
