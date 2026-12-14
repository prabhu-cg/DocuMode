import { dbError, type Db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { stableStringify } from "@/lib/stable-json";
import type { Json } from "@/lib/supabase/database.types";
import { loadDesignData, selectAll } from "@/modules/design-systems";
import { isReplaceableByGeneration } from "@/modules/editing";
import { planDocumentation, type PlannedPage } from "./plan";

export interface GenerationResult {
  pagesCreated: number;
  pagesRefreshed: number;
  /** Pages a person has changed: their structure and edits were left alone. */
  pagesKept: number;
  blocksAdded: number;
  blocksUpdated: number;
  blocksRemoved: number;
}

type ExistingPage = {
  id: string;
  slug: string;
  parent_id: string | null;
  component_id: string | null;
  origin: "generated" | "manual";
  position: number;
  title: string;
  updated_at: string;
  generated_at: string | null;
};
type ExistingBlock = {
  id: string;
  page_id: string;
  type: string;
  content: unknown;
  origin: "generated" | "manual";
  basis: string;
  edited_at: string | null;
  position: number;
  generation_key: string | null;
};

const chunk = <T>(items: T[], size = 400) =>
  Array.from({ length: Math.ceil(items.length / size) }, (_, i) =>
    items.slice(i * size, (i + 1) * size),
  );

/**
 * Creates or refreshes the suggested documentation. Safe to run again at any time:
 *  - a block a person edited is never changed;
 *  - a page a person has saved is never restructured (no blocks added or removed);
 *  - manual pages and manual blocks are never touched.
 * Runs as the caller, so only editors and above can do it.
 */
export async function generateDocumentation(
  db: Db,
  input: { designSystemId: string; workspaceId: string },
): Promise<GenerationResult> {
  const data = await loadDesignData(db, input.designSystemId);
  if (data.sources.length === 0 || (data.components.length === 0 && data.tokens.length === 0)) {
    throw new AppError(
      "validation_failed",
      "Import a design system before generating documentation.",
    );
  }

  const pages = await selectAll<ExistingPage>((from, to) =>
    db
      .from("doc_pages")
      .select(
        "id, slug, parent_id, component_id, origin, position, title, updated_at, generated_at",
      )
      .eq("design_system_id", input.designSystemId)
      .order("created_at")
      .order("id")
      .range(from, to),
  );
  const blocks = await selectAll<ExistingBlock>((from, to) =>
    db
      .from("doc_blocks")
      .select(
        "id, page_id, type, content, origin, basis, edited_at, position, generation_key, doc_pages!inner(design_system_id)",
      )
      .eq("doc_pages.design_system_id", input.designSystemId)
      .order("id")
      .range(from, to),
  );

  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const byComponent = new Map(
    pages.flatMap((p) => (p.component_id ? [[p.component_id, p] as const] : [])),
  );
  const blocksOf = new Map<string, ExistingBlock[]>();
  for (const b of blocks)
    (blocksOf.get(b.page_id) ?? blocksOf.set(b.page_id, []).get(b.page_id)!).push(b);

  const plan = planDocumentation(data, {
    slugByComponent: new Map(
      pages.flatMap((p) => (p.component_id ? [[p.component_id, p.slug] as const] : [])),
    ),
    takenSlugs: new Set(pages.map((p) => p.slug)),
  });

  const result: GenerationResult = {
    pagesCreated: 0,
    pagesRefreshed: 0,
    pagesKept: 0,
    blocksAdded: 0,
    blocksUpdated: 0,
    blocksRemoved: 0,
  };
  const idOfSlug = new Map(pages.map((p) => [p.slug, p.id]));
  const toInsert: {
    workspace_id: string;
    page_id: string;
    type: string;
    content: NonNullable<Json>;
    position: number;
    origin: "generated";
    basis: string;
    generation_key: string;
  }[] = [];
  const toDelete: string[] = [];
  const updates: PromiseLike<unknown>[] = [];

  const run = async (
    label: string,
    work: PromiseLike<{ error: { code?: string; message: string } | null }>,
  ) => {
    const { error } = await work;
    if (error) throw dbError(error, label);
  };

  for (const planned of plan) {
    const existing =
      (planned.componentId ? byComponent.get(planned.componentId) : undefined) ??
      bySlug.get(planned.slug);

    if (existing?.origin === "manual") continue; // Someone's own page with that address.

    if (!existing) {
      const created = await db
        .from("doc_pages")
        .insert({
          workspace_id: input.workspaceId,
          design_system_id: input.designSystemId,
          parent_id: planned.parentSlug ? (idOfSlug.get(planned.parentSlug) ?? null) : null,
          component_id: planned.componentId,
          title: planned.title,
          slug: planned.slug,
          position: planned.position,
          origin: "generated",
          generated_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (created.error) throw dbError(created.error);
      idOfSlug.set(planned.slug, created.data.id);
      result.pagesCreated += 1;
      for (const [index, { key, basis, block }] of planned.blocks.entries()) {
        toInsert.push({
          workspace_id: input.workspaceId,
          page_id: created.data.id,
          type: block.type,
          content: block.content as NonNullable<Json>,
          position: index,
          origin: "generated",
          basis,
          generation_key: key,
        });
        result.blocksAdded += 1;
      }
      continue;
    }

    idOfSlug.set(planned.slug, existing.id);
    // Saved by a person since it was generated? (Saving always moves updated_at past generated_at.)
    const touched = existing.generated_at === null || existing.updated_at > existing.generated_at;
    const current = blocksOf.get(existing.id) ?? [];
    const byKey = new Map(
      current.flatMap((b) => (b.generation_key ? [[b.generation_key, b] as const] : [])),
    );
    let changed = false;

    for (const [index, { key, basis, block }] of planned.blocks.entries()) {
      const found = byKey.get(key);
      if (found) {
        if (!isReplaceableByGeneration({ origin: found.origin, editedAt: found.edited_at }))
          continue;
        const same =
          found.type === block.type &&
          found.basis === basis &&
          stableStringify(found.content) === stableStringify(block.content);
        const moved = !touched && found.position !== index;
        if (!same || moved) {
          updates.push(
            db
              .from("doc_blocks")
              .update({
                type: block.type,
                content: block.content as NonNullable<Json>,
                basis,
                ...(touched ? {} : { position: index }),
              })
              .eq("id", found.id)
              .then(({ error }) => {
                if (error) throw dbError(error);
              }),
          );
          if (!same) result.blocksUpdated += 1;
          changed = true;
        }
      } else if (!touched) {
        toInsert.push({
          workspace_id: input.workspaceId,
          page_id: existing.id,
          type: block.type,
          content: block.content as NonNullable<Json>,
          position: index,
          origin: "generated",
          basis,
          generation_key: key,
        });
        result.blocksAdded += 1;
        changed = true;
      }
    }
    if (!touched) {
      const keep = new Set(planned.blocks.map((b) => b.key));
      for (const b of current) {
        if (
          b.generation_key &&
          !keep.has(b.generation_key) &&
          isReplaceableByGeneration({ origin: b.origin, editedAt: b.edited_at })
        ) {
          toDelete.push(b.id);
          result.blocksRemoved += 1;
          changed = true;
        }
      }
      // Re-stamp generated_at: the page row changes now, and that must not look like a person's edit.
      await run(
        "Could not refresh a page",
        db
          .from("doc_pages")
          .update({
            title: planned.title,
            position: planned.position,
            parent_id: planned.parentSlug ? (idOfSlug.get(planned.parentSlug) ?? null) : null,
            generated_at: new Date().toISOString(),
          })
          .eq("id", existing.id),
      );
    }
    if (touched) result.pagesKept += 1;
    else if (changed) result.pagesRefreshed += 1;
  }

  await Promise.all(updates);
  for (const ids of chunk(toDelete))
    await run("Could not remove old blocks", db.from("doc_blocks").delete().in("id", ids));
  for (const rows of chunk(toInsert))
    await run("Could not add blocks", db.from("doc_blocks").insert(rows));
  return result;
}

export type { PlannedPage };
