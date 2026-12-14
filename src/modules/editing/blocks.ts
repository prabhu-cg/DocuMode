import { z } from "zod";

/**
 * Documentation blocks. Structured data rendered by our own components; there is deliberately
 * no raw HTML block type, so nothing a person (or an import) writes can inject markup.
 */
const Text = (max: number) => z.string().max(max);
const Id = z.uuid();

/** https only, no embedded credentials. A link block never loads anything; it is only a link. */
export const SafeUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  }, "Use a full https:// address");

export const TOKEN_TYPES = [
  "color",
  "typography",
  "spacing",
  "dimension",
  "effect",
  "number",
  "string",
  "boolean",
  "unsupported",
] as const;
export const TokenType = z.enum(TOKEN_TYPES);

export const CALLOUT_TONES = ["info", "warning", "success", "suggestion"] as const;

export const DocBlock = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("heading"),
    content: z.strictObject({ level: z.union([z.literal(2), z.literal(3)]), text: Text(500) }),
  }),
  z.strictObject({
    type: z.literal("paragraph"),
    content: z.strictObject({ text: Text(20_000) }),
  }),
  z.strictObject({
    type: z.literal("image"),
    content: z.strictObject({ assetId: Id, alt: Text(300), caption: Text(300).optional() }),
  }),
  z.strictObject({
    type: z.literal("component-preview"),
    content: z.strictObject({ componentId: Id, caption: Text(300).optional() }),
  }),
  z.strictObject({
    type: z.literal("properties-table"),
    content: z.strictObject({ componentId: Id }),
  }),
  z.strictObject({
    type: z.literal("code"),
    content: z.strictObject({
      language: Text(30),
      code: Text(20_000),
      caption: Text(300).optional(),
    }),
  }),
  z.strictObject({
    type: z.literal("token-reference"),
    content: z.discriminatedUnion("mode", [
      z.strictObject({ mode: z.literal("all") }),
      z.strictObject({ mode: z.literal("type"), tokenType: TokenType }),
      z.strictObject({ mode: z.literal("ids"), tokenIds: z.array(Id).min(1).max(500) }),
    ]),
  }),
  z.strictObject({
    type: z.literal("do-dont"),
    content: z.strictObject({ doText: Text(2000), dontText: Text(2000) }),
  }),
  z.strictObject({
    type: z.literal("callout"),
    content: z.strictObject({
      tone: z.enum(CALLOUT_TONES),
      title: Text(120).optional(),
      text: Text(4000),
    }),
  }),
  z.strictObject({ type: z.literal("divider"), content: z.strictObject({}) }),
  z.strictObject({
    type: z.literal("link"),
    content: z.strictObject({
      url: SafeUrl,
      label: Text(200).min(1),
      description: Text(500).optional(),
    }),
  }),
]);
export type DocBlock = z.infer<typeof DocBlock>;
export type DocBlockType = DocBlock["type"];

export const BLOCK_TYPES = [
  "heading",
  "paragraph",
  "image",
  "component-preview",
  "properties-table",
  "code",
  "token-reference",
  "do-dont",
  "callout",
  "divider",
  "link",
] as const satisfies readonly DocBlockType[];

export const BLOCK_LABELS: Record<DocBlockType, string> = {
  heading: "Heading",
  paragraph: "Paragraph",
  image: "Image",
  "component-preview": "Component preview",
  "properties-table": "Properties table",
  code: "Code snippet",
  "token-reference": "Token reference",
  "do-dont": "Do / Don’t",
  callout: "Callout",
  divider: "Divider",
  link: "External link",
};

/** What a new block of each type starts as. */
export function blankBlock(type: DocBlockType): DocBlock {
  switch (type) {
    case "heading":
      return { type, content: { level: 2, text: "" } };
    case "paragraph":
      return { type, content: { text: "" } };
    case "image":
      return { type, content: { assetId: "", alt: "" } } as unknown as DocBlock;
    case "component-preview":
    case "properties-table":
      return { type, content: { componentId: "" } } as unknown as DocBlock;
    case "code":
      return { type, content: { language: "tsx", code: "" } };
    case "token-reference":
      return { type, content: { mode: "type", tokenType: "color" } };
    case "do-dont":
      return { type, content: { doText: "", dontText: "" } };
    case "callout":
      return { type, content: { tone: "info", text: "" } };
    case "divider":
      return { type, content: {} };
    case "link":
      return { type, content: { url: "", label: "" } };
  }
}

/** Where a block's content came from, so facts and suggestions stay distinguishable. */
export const BLOCK_BASES = ["extracted", "suggested", "authored"] as const;
export type BlockBasis = (typeof BLOCK_BASES)[number];

export interface StoredBlock {
  id: string;
  type: DocBlockType;
  content: unknown;
  origin: "generated" | "manual";
  basis: BlockBasis;
  editedAt: string | null;
  generationKey: string | null;
}

/**
 * A suggestion nobody has touched is a prompt, not documentation: it is shown in the editor but
 * left out of the published site and the exports.
 */
export function isPublishable(block: Pick<StoredBlock, "basis" | "editedAt">): boolean {
  return block.basis !== "suggested" || block.editedAt !== null;
}

/** Regeneration may replace only blocks that were generated and never edited by a person. */
export function isReplaceableByGeneration(block: {
  origin: "generated" | "manual";
  editedAt: string | null;
}): boolean {
  return block.origin === "generated" && block.editedAt === null;
}
