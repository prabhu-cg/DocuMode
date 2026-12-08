import "server-only";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { parseInput } from "@/lib/errors";
import { slugify, withSuffix } from "@/lib/slug";
import { z } from "zod";
import { WorkspaceName, WorkspaceRole } from "./roles";

export async function listWorkspaces(db: Db) {
  const { data, error } = await db.from("workspaces").select("id, name, slug").order("name");
  if (error) throw dbError(error);
  return data;
}

/** Returns the new slug. A taken slug gets a random suffix rather than revealing who has it. */
export async function createWorkspace(db: Db, input: unknown): Promise<string> {
  const name = parseInput(z.object({ name: WorkspaceName }), { name: input }).name;
  let slug = slugify(name, "workspace");
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await db.rpc("create_workspace", { p_name: name, p_slug: slug });
    if (!error) return slug;
    if (error.code !== "23505") throw dbError(error);
    slug = withSuffix(slugify(name, "workspace"));
  }
  throw dbError({ code: "23505", message: "slug" }, "Choose a different name");
}

export async function listMembers(db: Db, workspaceId: string) {
  const { data, error } = await db
    .from("workspace_members")
    .select("id, role, user_id, profiles(email)")
    .eq("workspace_id", workspaceId)
    .order("created_at");
  if (error) throw dbError(error);
  return data.map((member) => ({
    id: member.id,
    userId: member.user_id,
    role: WorkspaceRole.parse(member.role),
    email: member.profiles?.email ?? "Unknown",
  }));
}

export async function changeMemberRole(
  db: Db,
  workspaceId: string,
  memberId: unknown,
  role: unknown,
): Promise<void> {
  const input = parseInput(z.object({ memberId: z.uuid(), role: WorkspaceRole }), {
    memberId,
    role,
  });
  const { data, error } = await db
    .from("workspace_members")
    .update({ role: input.role })
    .eq("id", input.memberId)
    .eq("workspace_id", workspaceId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function removeMember(db: Db, workspaceId: string, memberId: unknown): Promise<void> {
  const id = parseInput(z.object({ memberId: z.uuid() }), { memberId }).memberId;
  const { data, error } = await db
    .from("workspace_members")
    .delete()
    .eq("id", id)
    .eq("workspace_id", workspaceId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

/** Workspaces with what their cards show. RLS limits rows to the caller's workspaces. */
export async function listWorkspaceCards(db: Db, userId: string) {
  const { data, error } = await db
    .from("workspaces")
    .select(
      "id, name, slug, updated_at, design_systems(updated_at), workspace_members(user_id, role)",
    )
    .order("name");
  if (error) throw dbError(error);
  return data.map((workspace) => ({
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    role: WorkspaceRole.parse(
      workspace.workspace_members.find((member) => member.user_id === userId)?.role ?? "viewer",
    ),
    designSystems: workspace.design_systems.length,
    // Work inside the workspace counts as editing it.
    editedAt: [workspace.updated_at, ...workspace.design_systems.map((system) => system.updated_at)]
      .sort()
      .at(-1)!,
  }));
}

/** The slug stays, so existing links keep working. */
export async function renameWorkspace(db: Db, workspaceId: string, input: unknown): Promise<void> {
  const name = parseInput(z.object({ name: WorkspaceName }), { name: input }).name;
  const { data, error } = await db
    .from("workspaces")
    .update({ name })
    .eq("id", workspaceId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function deleteWorkspace(db: Db, workspaceId: string): Promise<void> {
  const { data, error } = await db.from("workspaces").delete().eq("id", workspaceId).select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}
