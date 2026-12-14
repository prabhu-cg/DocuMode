import type { DocumentationSnapshot } from "@/modules/publishing";

export const EXPORT_FORMAT = "documode.documentation";
export const EXPORT_VERSION = "1.0.0";

/**
 * The structured export. It keeps the block structure exactly as authored, says which blocks were
 * extracted, suggested or written by a person, and carries source identifiers so each fact can be
 * traced back to the file it came from.
 */
export function exportJson(snapshot: DocumentationSnapshot, exportedAt = new Date().toISOString()) {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt,
    designSystem: snapshot.designSystem,
    template: snapshot.template,
    sources: snapshot.sources,
    pages: snapshot.pages.map((page) => ({
      slug: page.slug,
      title: page.title,
      parentSlug: page.parentSlug,
      componentId: page.componentId,
      blocks: page.blocks.map((b) => ({
        id: b.id,
        type: b.block.type,
        content: b.block.content,
        basis: b.basis,
        origin: b.origin,
        edited: b.edited,
      })),
    })),
    components: Object.values(snapshot.components).map((c) => ({
      ...c,
      provenance: { source: c.source, externalId: c.externalId },
    })),
    tokens: Object.values(snapshot.tokens).map((t) => ({
      ...t,
      provenance: { source: t.source, externalId: t.externalId },
    })),
    assets: snapshot.assets,
  };
}
