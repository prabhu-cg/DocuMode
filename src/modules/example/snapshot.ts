import { planDocumentation } from "@/modules/generation";
import {
  DocumentationSnapshot,
  publishableView,
  snapshotParts,
  SNAPSHOT_VERSION,
  type SnapshotBlock,
  type SnapshotPage,
} from "@/modules/publishing";
import type { TemplateId } from "@/modules/billing";
import type { DocBlock } from "@/modules/editing";
import { exampleDesignData } from "./data";
import { stableUuid } from "./ids";

/**
 * The sample's documentation: what the real generator writes from the sample's data, plus a few
 * blocks a person might add, so that all three kinds are on show. Extracted blocks state facts from
 * the file, suggested blocks are prompts, and authored blocks are written by a person.
 */
const authored = (
  slug: string,
  key: string,
  block: DocBlock,
  basis: SnapshotBlock["basis"] = "authored",
): SnapshotBlock => ({
  id: stableUuid(`block:${slug}:${key}`),
  basis,
  origin: "manual",
  edited: true,
  block,
});

function buildPages(): SnapshotPage[] {
  const data = exampleDesignData();
  const plan = planDocumentation(data, { slugByComponent: new Map(), takenSlugs: new Set() });
  const pages: SnapshotPage[] = plan.map((page) => ({
    id: stableUuid(`page:${page.slug}`),
    slug: page.slug,
    title: page.title,
    parentSlug: page.parentSlug,
    componentId: page.componentId,
    blocks: page.blocks.map(({ key, basis, block }): SnapshotBlock => ({
      id: stableUuid(`block:${page.slug}:${key}`),
      basis,
      origin: "generated",
      edited: false,
      block,
    })),
  }));
  const page = (slug: string) => pages.find((p) => p.slug === slug)!;
  const insertAfter = (slug: string, afterKey: string, block: SnapshotBlock) => {
    const target = page(slug);
    const index = target.blocks.findIndex((b) => b.id === stableUuid(`block:${slug}:${afterKey}`));
    target.blocks.splice(index + 1, 0, block);
  };

  // Written by a person.
  insertAfter(
    "overview",
    "h-purpose",
    authored("overview", "purpose", {
      type: "paragraph",
      content: {
        text: "A small, invented design system that exists to show what DocuMode produces from a Figma file. Nothing in it describes a real product.",
      },
    }),
  );
  page("components-button").blocks.unshift(
    authored("components-button", "description", {
      type: "paragraph",
      content: { text: "The main way to move a task forward. Use one primary button in a view." },
    }),
  );
  insertAfter(
    "components-button",
    "properties",
    authored("components-button", "do-dont", {
      type: "do-dont",
      content: {
        doText: "Use one primary button in a view, for the one thing to do next.",
        dontText: "Put two primary buttons side by side.",
      },
    }),
  );
  // A suggestion a person has answered: now it is theirs, and it is published.
  const card = page("components-card");
  const prompt = card.blocks.findIndex(
    (b) => b.id === stableUuid("block:components-card:usage-prompt"),
  );
  card.blocks[prompt] = {
    ...card.blocks[prompt]!,
    edited: true,
    block: {
      type: "callout",
      content: {
        tone: "info",
        text: "Use a card for one idea and the single action that follows from it.",
      },
    },
  };
  return pages;
}

const cache = new Map<string, DocumentationSnapshot>();

/**
 * `view: "full"` is everything, prompts included, as the editor shows it. `"published"` is what a
 * visitor to the published site, or a reader of an export, would see.
 */
export function exampleSnapshot(
  view: "full" | "published",
  template: TemplateId = "minimal",
): DocumentationSnapshot {
  const key = `${view}:${template}`;
  const found = cache.get(key);
  if (found) return found;
  const data = exampleDesignData();
  const full = DocumentationSnapshot.parse({
    version: SNAPSHOT_VERSION,
    builtAt: "2026-12-14T16:00:00.000Z",
    designSystem: { name: data.designSystem.name, description: data.designSystem.description },
    template,
    branding: true,
    pages: buildPages(),
    ...snapshotParts(data),
    assets: Object.fromEntries(
      data.assets.map((a) => [a.id, { name: a.name, mediaType: a.mediaType }]),
    ),
    sources: data.sources.map((s) => ({ name: s.name, importedAt: s.capturedAt })),
    hiddenSuggestions: 0,
  });
  const result = view === "full" ? full : publishableView(full);
  cache.set(key, result);
  return result;
}
