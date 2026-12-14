import "server-only";
import { z } from "zod";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { parseInput } from "@/lib/errors";
import { slugify, withSuffix } from "@/lib/slug";
import {
  assertCanCreateDesignSystem,
  assertCanUseTemplate,
  getEntitlements,
  TEMPLATE_IDS,
} from "@/modules/billing";

export * from "./dashboard";
export * from "./data";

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
    .select("id, name, slug, description, template, updated_at")
    .eq("workspace_id", workspaceId)
    .order("name");
  if (error) throw dbError(error);
  return data;
}

/**
 * Returns the new id. The plan's design-system allowance is checked here, on the server, whatever
 * the interface showed. (Two simultaneous requests could both pass; the Free plan accepts that.)
 */
export async function createDesignSystem(
  db: Db,
  owner: { workspaceId: string; userId: string },
  input: { name: unknown; description: unknown },
): Promise<string> {
  const values = parseInput(DesignSystemInput, input);
  const existing = await db
    .from("design_systems")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", owner.workspaceId);
  if (existing.error) throw dbError(existing.error);
  assertCanCreateDesignSystem(await getEntitlements(db, owner.workspaceId), existing.count ?? 0);

  let slug = slugify(values.name, "design-system");
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await db
      .from("design_systems")
      .insert({ ...values, slug, workspace_id: owner.workspaceId, created_by: owner.userId })
      .select("id")
      .single();
    if (!error) return data.id;
    if (error.code !== "23505") throw dbError(error);
    slug = withSuffix(slugify(values.name, "design-system"));
  }
  throw dbError({ code: "23505", message: "slug" }, "Choose a different name");
}

export async function updateDesignSystem(
  db: Db,
  id: string,
  input: { name: unknown; description: unknown },
): Promise<void> {
  const { data, error } = await db
    .from("design_systems")
    .update(parseInput(DesignSystemInput, input))
    .eq("id", id)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function renameDesignSystem(db: Db, id: string, input: unknown): Promise<void> {
  const { name } = parseInput(DesignSystemInput.pick({ name: true }), { name: input });
  const { data, error } = await db
    .from("design_systems")
    .update({ name })
    .eq("id", id)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function setTemplate(
  db: Db,
  workspaceId: string,
  id: string,
  template: unknown,
): Promise<void> {
  const { template: chosen } = parseInput(z.object({ template: z.enum(TEMPLATE_IDS) }), {
    template,
  });
  assertCanUseTemplate(await getEntitlements(db, workspaceId), chosen);
  const { data, error } = await db
    .from("design_systems")
    .update({ template: chosen })
    .eq("id", id)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function deleteDesignSystem(db: Db, id: string): Promise<void> {
  const { data, error } = await db.from("design_systems").delete().eq("id", id).select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}
