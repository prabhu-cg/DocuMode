import { z } from "zod";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { AppError, parseInput } from "@/lib/errors";
import type { Json } from "@/lib/supabase/database.types";
import { slugify, withSuffix } from "@/lib/slug";
import { BLOCK_BASES, DocBlock, type StoredBlock, type DocBlockType } from "./blocks";

export interface DocPage {
  id: string;
  parentId: string | null;
  componentId: string | null;
  title: string;
  slug: string;
  position: number;
  origin: "generated" | "manual";
  /** Changes on every save. Sent back with a save so a stale editor cannot overwrite newer work. */
  version: string;
  generatedAt: string | null;
}

const PAGE_COLUMNS =
  "id, parent_id, component_id, title, slug, position, origin, updated_at, generated_at";
type PageRow = {
  id: string;
  parent_id: string | null;
  component_id: string | null;
  title: string;
  slug: string;
  position: number;
  origin: "generated" | "manual";
  updated_at: string;
  generated_at: string | null;
};

const toPage = (row: PageRow): DocPage => ({
  id: row.id,
  parentId: row.parent_id,
  componentId: row.component_id,
  title: row.title,
  slug: row.slug,
  position: row.position,
  origin: row.origin,
  version: row.updated_at,
  generatedAt: row.generated_at,
});

export async function listPages(db: Db, designSystemId: string): Promise<DocPage[]> {
  const { data, error } = await db
    .from("doc_pages")
    .select(PAGE_COLUMNS)
    .eq("design_system_id", designSystemId)
    .order("position")
    .order("created_at");
  if (error) throw dbError(error);
  return data.map(toPage);
}

export async function getPage(db: Db, designSystemId: string, pageId: string) {
  const page = await db
    .from("doc_pages")
    .select(PAGE_COLUMNS)
    .eq("design_system_id", designSystemId)
    .eq("id", pageId)
    .maybeSingle();
  if (page.error) throw dbError(page.error);
  if (!page.data) return null;
  const blocks = await db
    .from("doc_blocks")
    .select("id, type, content, origin, basis, edited_at, generation_key")
    .eq("page_id", pageId)
    .order("position")
    .order("created_at");
  if (blocks.error) throw dbError(blocks.error);
  return {
    page: toPage(page.data),
    blocks: blocks.data.map((b): StoredBlock => ({
      id: b.id,
      type: b.type as DocBlockType,
      content: b.content,
      origin: b.origin,
      basis: BLOCK_BASES.find((basis) => basis === b.basis) ?? "authored",
      editedAt: b.edited_at,
      generationKey: b.generation_key,
    })),
  };
}

const Title = z.string().trim().min(1, "Give the page a title").max(200);

async function freeSlug(db: Db, designSystemId: string, title: string): Promise<string> {
  const base = slugify(title, "page").slice(0, 70);
  const { data, error } = await db
    .from("doc_pages")
    .select("slug")
    .eq("design_system_id", designSystemId);
  if (error) throw dbError(error);
  const taken = new Set(data.map((row) => row.slug));
  let slug = base;
  while (taken.has(slug)) slug = withSuffix(base);
  return slug;
}

export async function createPage(
  db: Db,
  owner: { designSystemId: string; workspaceId: string },
  input: { parentId: string | null; title: unknown },
): Promise<DocPage> {
  const { title } = parseInput(z.object({ title: Title }), { title: input.title });
  if (input.parentId) {
    const parent = await db
      .from("doc_pages")
      .select("id, parent_id")
      .eq("design_system_id", owner.designSystemId)
      .eq("id", input.parentId)
      .maybeSingle();
    if (parent.error) throw dbError(parent.error);
    if (!parent.data) throw new AppError("not_found", "That section no longer exists");
    // Two levels only: sections and their pages.
    if (parent.data.parent_id)
      throw new AppError("validation_failed", "Pages can only be added to a section");
  }
  const siblings = await db
    .from("doc_pages")
    .select("position")
    .eq("design_system_id", owner.designSystemId)
    .order("position", { ascending: false })
    .limit(1);
  if (siblings.error) throw dbError(siblings.error);

  for (let attempt = 0; attempt < 3; attempt++) {
    const slug =
      attempt === 0
        ? await freeSlug(db, owner.designSystemId, title)
        : withSuffix(slugify(title, "page"));
    const { data, error } = await db
      .from("doc_pages")
      .insert({
        workspace_id: owner.workspaceId,
        design_system_id: owner.designSystemId,
        parent_id: input.parentId,
        title,
        slug,
        position: (siblings.data[0]?.position ?? 0) + 1,
        origin: "manual",
      })
      .select(PAGE_COLUMNS)
      .single();
    if (!error) return toPage(data);
    if (error.code !== "23505") throw dbError(error);
  }
  throw new AppError("conflict", "Choose a different title");
}

export async function renamePage(db: Db, designSystemId: string, pageId: string, title: unknown) {
  const parsed = parseInput(z.object({ title: Title }), { title });
  const { data, error } = await db
    .from("doc_pages")
    .update({ title: parsed.title })
    .eq("design_system_id", designSystemId)
    .eq("id", pageId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export async function deletePage(db: Db, designSystemId: string, pageId: string) {
  const { data, error } = await db
    .from("doc_pages")
    .delete()
    .eq("design_system_id", designSystemId)
    .eq("id", pageId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

const SaveInput = z.array(z.strictObject({ id: z.uuid().optional(), block: DocBlock })).max(500);

/** The editor's whole page, in order. Saved atomically; refused if someone saved in between. */
export async function saveBlocks(
  db: Db,
  input: {
    designSystemId: string;
    pageId: string;
    expectedVersion: string;
    blocks: { id?: string | undefined; type: string; content: unknown }[];
  },
): Promise<{ version: string }> {
  const owned = await db
    .from("doc_pages")
    .select("id")
    .eq("design_system_id", input.designSystemId)
    .eq("id", input.pageId)
    .maybeSingle();
  if (owned.error) throw dbError(owned.error);
  if (!owned.data) throw new AppError("not_found", "Page not found");

  const blocks = parseInput(
    SaveInput,
    input.blocks.map((b) => ({
      ...(b.id ? { id: b.id } : {}),
      block: { type: b.type, content: b.content },
    })),
  );
  const { data, error } = await db.rpc("save_doc_blocks", {
    p_page_id: input.pageId,
    p_expected: input.expectedVersion,
    p_blocks: blocks.map((b) => ({
      ...(b.id ? { id: b.id } : {}),
      type: b.block.type,
      content: b.block.content,
    })) as unknown as Json,
  });
  if (error) {
    if (error.code === "40001") {
      throw new AppError(
        "conflict",
        "Someone else saved this page since you opened it. Reload to see their changes; your edits are still on screen.",
      );
    }
    if (error.code === "P0002") throw new AppError("not_found", "Page not found");
    throw dbError(error);
  }
  return { version: data };
}
