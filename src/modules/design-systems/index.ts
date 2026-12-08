import "server-only";
import { z } from "zod";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { parseInput } from "@/lib/errors";
import { slugify, withSuffix } from "@/lib/slug";

/** Design-system management: the container that sources, data and documentation belong to. */
const DesignSystemInput = z.object({
  name: z.string().trim().min(1).max(160),
  description: z
    .string()
    .trim()
    .max(2000)
    .transform((value) => value || null),
});

export async function listDesignSystems(db: Db, workspaceId: string) {
  const { data, error } = await db
    .from("design_systems")
    .select("id, name, slug, description, updated_at")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) throw dbError(error);
  return data;
}

export async function getDesignSystem(db: Db, workspaceId: string, slug: string) {
  const { data, error } = await db
    .from("design_systems")
    .select("id, name, slug, description")
    .eq("workspace_id", workspaceId)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw dbError(error);
  return data;
}

/** Returns the new slug, which stays stable across later renames. */
export async function createDesignSystem(
  db: Db,
  owner: { workspaceId: string; userId: string },
  input: { name: unknown; description: unknown },
): Promise<string> {
  const values = parseInput(DesignSystemInput, input);
  let slug = slugify(values.name, "design-system");
  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await db
      .from("design_systems")
      .insert({ ...values, slug, workspace_id: owner.workspaceId, created_by: owner.userId });
    if (!error) return slug;
    if (error.code !== "23505") throw dbError(error);
    slug = withSuffix(slugify(values.name, "design-system"));
  }
  throw dbError({ code: "23505", message: "slug" }, "Choose a different name");
}

export async function updateDesignSystem(
  db: Db,
  workspaceId: string,
  slug: string,
  input: { name: unknown; description: unknown },
): Promise<void> {
  const { data, error } = await db
    .from("design_systems")
    .update(parseInput(DesignSystemInput, input))
    .eq("workspace_id", workspaceId)
    .eq("slug", slug)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function deleteDesignSystem(db: Db, workspaceId: string, slug: string): Promise<void> {
  const { data, error } = await db
    .from("design_systems")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("slug", slug)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function renameDesignSystem(
  db: Db,
  workspaceId: string,
  slug: string,
  input: unknown,
): Promise<void> {
  const { name } = parseInput(DesignSystemInput.pick({ name: true }), { name: input });
  const { data, error } = await db
    .from("design_systems")
    .update({ name })
    .eq("workspace_id", workspaceId)
    .eq("slug", slug)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}
