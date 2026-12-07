import { z } from "zod";

/**
 * Documentation editing. Blocks are structured data rendered by our own components;
 * there is deliberately no raw HTML block type.
 */
export const DocBlock = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("heading"),
    content: z.strictObject({
      level: z.union([z.literal(2), z.literal(3)]),
      text: z.string().max(500),
    }),
  }),
  z.strictObject({
    type: z.literal("paragraph"),
    content: z.strictObject({ text: z.string().max(20_000) }),
  }),
]);
export type DocBlock = z.infer<typeof DocBlock>;

export interface DraftPage {
  title: string;
  slug: string;
  componentExternalId?: string;
  blocks: DocBlock[];
}

/** Regeneration may replace only blocks that were generated and never edited by a person. */
export function isReplaceableByGeneration(block: {
  origin: "generated" | "manual";
  editedAt: string | null;
}): boolean {
  return block.origin === "generated" && block.editedAt === null;
}
