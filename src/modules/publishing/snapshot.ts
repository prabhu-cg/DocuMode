import { z } from "zod";
import type { Db } from "@/lib/db";
import { loadDesignData, selectAll, type DesignData } from "@/modules/design-systems";
import { BLOCK_BASES, DocBlock, isPublishable } from "@/modules/editing";

/**
 * A self-contained, validated rendering of the documentation: its pages, and the component and
 * token facts those pages refer to. The preview, the public site and both exports read this and
 * nothing else, which is what keeps private workspace data out of public routes.
 */
export const SNAPSHOT_VERSION = 1;

const Size = z.strictObject({ width: z.number(), height: z.number() }).nullable();
const Name = z.string().max(500);

export const SnapshotBlock = z.strictObject({
  id: z.string(),
  basis: z.enum(BLOCK_BASES),
  origin: z.enum(["generated", "manual"]),
  edited: z.boolean(),
  block: DocBlock,
});
export type SnapshotBlock = z.infer<typeof SnapshotBlock>;

const SnapshotPage = z.strictObject({
  id: z.string(),
  slug: z.string().max(80),
  title: z.string().max(200),
  parentSlug: z.string().nullable(),
  componentId: z.string().nullable(),
  blocks: z.array(SnapshotBlock),
});
export type SnapshotPage = z.infer<typeof SnapshotPage>;

const SnapshotComponent = z.strictObject({
  id: z.string(),
  name: Name,
  kind: z.enum(["component", "component-set"]),
  description: z.string().nullable(),
  size: Size,
  links: z.array(z.string()),
  previewAssetId: z.string().nullable(),
  removed: z.boolean(),
  source: Name,
  externalId: z.string(),
  properties: z.array(
    z.strictObject({
      name: Name,
      type: z.string(),
      defaultValue: z.unknown(),
      options: z.array(z.string()).nullable(),
    }),
  ),
  variants: z.array(
    z.strictObject({ name: Name, propertyValues: z.record(z.string(), z.string()), size: Size }),
  ),
  tokenIds: z.array(z.string()),
});
export type SnapshotComponent = z.infer<typeof SnapshotComponent>;

const SnapshotToken = z.strictObject({
  id: z.string(),
  name: Name,
  groupPath: z.array(Name),
  type: z.string(),
  description: z.string().nullable(),
  codeSyntax: z
    .strictObject({
      web: z.string().optional(),
      android: z.string().optional(),
      ios: z.string().optional(),
    })
    .nullable(),
  source: Name,
  externalId: z.string(),
  values: z.array(
    z.discriminatedUnion("kind", [
      z.strictObject({ mode: Name, kind: z.literal("literal"), value: z.unknown() }),
      z.strictObject({
        mode: Name,
        kind: z.literal("alias"),
        tokenId: z.string().nullable(),
        name: Name,
      }),
    ]),
  ),
});
export type SnapshotToken = z.infer<typeof SnapshotToken>;

export const DocumentationSnapshot = z.strictObject({
  version: z.literal(SNAPSHOT_VERSION),
  builtAt: z.string(),
  designSystem: z.strictObject({ name: Name, description: z.string().nullable() }),
  template: z.enum(["minimal", "editorial", "technical"]),
  /** Free-plan documentation carries a DocuMode credit. */
  branding: z.boolean(),
  pages: z.array(SnapshotPage),
  components: z.record(z.string(), SnapshotComponent),
  tokens: z.record(z.string(), SnapshotToken),
  assets: z.record(z.string(), z.strictObject({ name: Name, mediaType: z.string() })),
  sources: z.array(z.strictObject({ name: Name, importedAt: z.string().nullable() })),
  /** Suggestions left out because nobody has written anything in them. */
  hiddenSuggestions: z.number(),
});
export type DocumentationSnapshot = z.infer<typeof DocumentationSnapshot>;

/** The component and token facts a snapshot carries, from what is stored. Shared by publishing and the example. */
export function snapshotParts(data: DesignData) {
  const sourceName = new Map(data.sources.map((s) => [s.id, s.name]));
  return {
    components: Object.fromEntries(
      data.components.map((c) => [
        c.id,
        {
          id: c.id,
          name: c.name,
          kind: c.kind,
          description: c.description,
          size: c.size,
          links: c.links,
          previewAssetId: c.previewAssetId,
          removed: c.removed,
          source: sourceName.get(c.sourceId) ?? "Unknown source",
          externalId: c.externalId,
          properties: c.properties.map((p) => ({
            name: p.name,
            type: p.type,
            defaultValue: p.defaultValue ?? null,
            options: p.options,
          })),
          variants: c.variants
            .slice(0, 200)
            .map((v) => ({ name: v.name, propertyValues: v.propertyValues, size: v.size })),
          tokenIds: c.tokenIds,
        },
      ]),
    ),
    tokens: Object.fromEntries(
      data.tokens.map((t) => [
        t.id,
        {
          id: t.id,
          name: t.name,
          groupPath: t.groupPath,
          type: t.type,
          description: t.description,
          codeSyntax: t.codeSyntax && Object.keys(t.codeSyntax).length > 0 ? t.codeSyntax : null,
          source: sourceName.get(t.sourceId) ?? "Unknown source",
          externalId: t.externalId,
          values: t.values,
        },
      ]),
    ),
  };
}

/**
 * What a reader of the published site, or of an export, would see: unedited suggestions are prompts
 * for the author, not documentation, so they are left out, and so is any page (or section) left
 * with nothing to show. Pure, so the example can show the same thing from a snapshot it holds.
 */
export function publishableView(full: DocumentationSnapshot): DocumentationSnapshot {
  let hidden = 0;
  const pages = full.pages.map((page) => ({
    ...page,
    blocks: page.blocks.filter((b) => {
      const keep = isPublishable({ basis: b.basis, editedAt: b.edited ? "edited" : null });
      if (!keep) hidden += 1;
      return keep;
    }),
  }));
  const hasContent = new Set(pages.filter((p) => p.blocks.length > 0).map((p) => p.slug));
  for (const p of pages) if (p.parentSlug && hasContent.has(p.slug)) hasContent.add(p.parentSlug);
  const visible = pages.filter((p) => hasContent.has(p.slug));
  const shown = new Set<string>();
  for (const c of Object.values(full.components)) if (c.previewAssetId) shown.add(c.previewAssetId);
  for (const page of visible) {
    for (const { block } of page.blocks)
      if (block.type === "image") shown.add(block.content.assetId);
  }
  return {
    ...full,
    pages: visible,
    assets: Object.fromEntries(Object.entries(full.assets).filter(([id]) => shown.has(id))),
    hiddenSuggestions: hidden,
  };
}

export interface SnapshotOptions {
  /** The editor shows prompts; the published site and the exports do not. */
  includeSuggestions: boolean;
  branding: boolean;
  template?: DocumentationSnapshot["template"];
}

type PageRow = {
  id: string;
  slug: string;
  title: string;
  parent_id: string | null;
  component_id: string | null;
  position: number;
};
type BlockRow = {
  id: string;
  page_id: string;
  type: string;
  content: unknown;
  origin: "generated" | "manual";
  basis: string;
  edited_at: string | null;
  position: number;
};

export async function buildSnapshot(
  db: Db,
  designSystemId: string,
  options: SnapshotOptions,
  preloaded?: DesignData,
): Promise<DocumentationSnapshot> {
  const data = preloaded ?? (await loadDesignData(db, designSystemId));
  const pages = await selectAll<PageRow>((from, to) =>
    db
      .from("doc_pages")
      .select("id, slug, title, parent_id, component_id, position")
      .eq("design_system_id", designSystemId)
      .order("position")
      .order("created_at")
      .range(from, to),
  );
  const blocks = await selectAll<BlockRow>((from, to) =>
    db
      .from("doc_blocks")
      .select(
        "id, page_id, type, content, origin, basis, edited_at, position, doc_pages!inner(design_system_id)",
      )
      .eq("doc_pages.design_system_id", designSystemId)
      .order("position")
      .order("created_at")
      .range(from, to),
  );
  let hidden = 0;
  const blocksOf = new Map<string, SnapshotBlock[]>();
  for (const row of blocks) {
    const basis = BLOCK_BASES.find((b) => b === row.basis) ?? "authored";
    const edited = row.edited_at !== null;
    if (!options.includeSuggestions && !isPublishable({ basis, editedAt: row.edited_at })) {
      hidden += 1;
      continue;
    }
    const parsed = DocBlock.safeParse({ type: row.type, content: row.content });
    if (!parsed.success) continue; // Never render a block we cannot validate.
    (blocksOf.get(row.page_id) ?? blocksOf.set(row.page_id, []).get(row.page_id)!).push({
      id: row.id,
      basis,
      origin: row.origin,
      edited,
      block: parsed.data,
    });
  }

  const slugOf = new Map(pages.map((p) => [p.id, p.slug]));
  const withBlocks = pages.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    parentSlug: p.parent_id ? (slugOf.get(p.parent_id) ?? null) : null,
    componentId: p.component_id,
    position: p.position,
    blocks: blocksOf.get(p.id) ?? [],
  }));
  // A page with nothing to show is left out, and so is a section whose pages are all empty.
  const hasContent = new Set<string>();
  for (const p of withBlocks) if (p.blocks.length > 0) hasContent.add(p.slug);
  for (const p of withBlocks)
    if (p.parentSlug && hasContent.has(p.slug)) hasContent.add(p.parentSlug);
  const visible = options.includeSuggestions
    ? withBlocks
    : withBlocks.filter((p) => hasContent.has(p.slug));

  const sections = visible.filter((p) => !p.parentSlug).sort((a, b) => a.position - b.position);
  const ordered = sections.flatMap((section) => [
    section,
    ...visible.filter((p) => p.parentSlug === section.slug).sort((a, b) => a.position - b.position),
  ]);
  // Children of a page that is itself missing would vanish: keep nothing orphaned.
  const known = new Set(ordered.map((p) => p.slug));

  const keptPages = ordered.filter((p) => !p.parentSlug || known.has(p.parentSlug));
  // Only images the pages actually show can be fetched from a public address.
  const referencedAssets = new Set<string>();
  for (const c of data.components) if (c.previewAssetId) referencedAssets.add(c.previewAssetId);
  for (const page of keptPages) {
    for (const { block } of page.blocks)
      if (block.type === "image") referencedAssets.add(block.content.assetId);
  }

  const parts = snapshotParts(data);
  return DocumentationSnapshot.parse({
    version: SNAPSHOT_VERSION,
    builtAt: new Date().toISOString(),
    designSystem: { name: data.designSystem.name, description: data.designSystem.description },
    template: options.template ?? data.designSystem.template,
    branding: options.branding,
    pages: keptPages.map((page) => ({
      id: page.id,
      slug: page.slug,
      title: page.title,
      parentSlug: page.parentSlug,
      componentId: page.componentId,
      blocks: page.blocks,
    })),
    components: parts.components,
    tokens: parts.tokens,
    assets: Object.fromEntries(
      data.assets
        .filter((a) => referencedAssets.has(a.id))
        .map((a) => [a.id, { name: a.name, mediaType: a.mediaType }]),
    ),
    sources: data.sources.map((s) => ({ name: s.name, importedAt: s.capturedAt })),
    hiddenSuggestions: hidden,
  });
}
