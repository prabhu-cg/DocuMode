import { z } from "zod";

/**
 * Canonical design-system model, v1. Source-agnostic: nothing here may name a design tool.
 *
 * Versioning: additive optional change = minor; removal, rename or changed meaning = major,
 * with a new module and a migration from the previous major.
 */
export const CANONICAL_SCHEMA_VERSION = "1.1.0";
// 1.1.0 (additive): component and variant `size`, component `previewAssetId` and `links`,
// token `codeSyntax`.

const Key = z.string().min(1).max(200);
const Name = z.string().min(1).max(500);
const Text = z.string().max(20_000);

/**
 * A fact a source may not be able to supply.
 *  available    the source provided it (the value may legitimately be empty)
 *  unavailable  the source can express it, but did not for this item
 *  unsupported  the source or adapter has no such concept
 * Never substitute a guess for the last two.
 */
export function field<T extends z.ZodType>(value: T) {
  return z.discriminatedUnion("status", [
    z.strictObject({ status: z.literal("available"), value }),
    z.strictObject({ status: z.literal("unavailable"), reason: Text.optional() }),
    z.strictObject({ status: z.literal("unsupported") }),
  ]);
}

export const Provenance = z.strictObject({
  externalId: Key,
  externalUrl: z.url({ protocol: /^https$/ }).optional(),
});

const entity = { id: Key, name: Name, provenance: Provenance };

// ── Values ────────────────────────────────────────────────────────────

const Channel = z.number().min(0).max(1);
export const ColorValue = z.strictObject({
  colorSpace: z.enum(["srgb", "display-p3"]),
  r: Channel,
  g: Channel,
  b: Channel,
  alpha: Channel,
});

export const DimensionValue = z.strictObject({
  value: z.number(),
  unit: z.enum(["px", "rem", "em", "percent", "pt"]),
});

export const TypographyValue = z.strictObject({
  fontFamily: field(z.string().min(1)),
  fontWeight: field(z.union([z.number().min(1).max(1000), z.string().min(1)])),
  fontSize: field(DimensionValue),
  lineHeight: field(z.union([DimensionValue, z.number().positive()])),
  letterSpacing: field(DimensionValue),
});

const ShadowEffect = z.strictObject({
  kind: z.enum(["drop-shadow", "inner-shadow"]),
  color: ColorValue,
  offsetX: DimensionValue,
  offsetY: DimensionValue,
  blur: DimensionValue,
  spread: field(DimensionValue),
});
const BlurEffect = z.strictObject({
  kind: z.enum(["layer-blur", "background-blur"]),
  radius: DimensionValue,
});
export const EffectValue = z.array(z.discriminatedUnion("kind", [ShadowEffect, BlurEffect])).min(1);

const Alias = z.strictObject({ kind: z.literal("alias"), tokenId: Key });

function modeValues<T extends z.ZodType>(literal: T) {
  return z
    .array(
      z.strictObject({
        mode: Name,
        value: z.discriminatedUnion("kind", [
          z.strictObject({ kind: z.literal("literal"), value: literal }),
          Alias,
        ]),
      }),
    )
    .min(1);
}

/** How a developer refers to a token in code, as the source records it. Never inferred. */
export const CodeSyntax = z.strictObject({
  web: z.string().max(500).optional(),
  android: z.string().max(500).optional(),
  ios: z.string().max(500).optional(),
});

function tokenOf<K extends string, T extends z.ZodType>(type: K, literal: T) {
  return z.strictObject({
    ...entity,
    type: z.literal(type),
    groupPath: z.array(Name).max(20),
    description: field(Text),
    codeSyntax: field(CodeSyntax),
    values: modeValues(literal),
  });
}

export const Token = z.discriminatedUnion("type", [
  tokenOf("color", ColorValue),
  tokenOf("typography", TypographyValue),
  tokenOf("spacing", DimensionValue),
  tokenOf("dimension", DimensionValue),
  tokenOf("effect", EffectValue),
  tokenOf("number", z.number()),
  tokenOf("string", Text),
  tokenOf("boolean", z.boolean()),
  // Something the source has that this schema cannot yet express: kept, not coerced.
  tokenOf("unsupported", z.json()),
]);

// ── Structure and components ──────────────────────────────────────────

export const Page = z.strictObject({
  ...entity,
  parentId: Key.nullable(),
  order: z.number().int().nonnegative(),
});

export const ComponentProperty = z.strictObject({
  ...entity,
  type: z.enum(["variant", "boolean", "text", "instance-swap", "unsupported"]),
  defaultValue: field(z.union([z.string(), z.boolean(), z.number()])),
  options: field(z.array(z.string())),
});

export const Size = z.strictObject({
  width: z.number().nonnegative(),
  height: z.number().nonnegative(),
});

export const Variant = z.strictObject({
  ...entity,
  /** property id → value */
  propertyValues: z.record(Key, z.string()),
  size: field(Size),
});

export const Component = z.strictObject({
  ...entity,
  /** A component set groups variants; a plain component has none. */
  kind: z.enum(["component", "component-set"]),
  pageId: Key.nullable(),
  description: field(Text),
  /** Of the component, or of its default variant for a component set. */
  size: field(Size),
  /** An asset showing the component. Never a remote URL. */
  previewAssetId: Key.nullable(),
  /** Documentation links the source holds for the component. */
  links: field(z.array(z.url({ protocol: /^https$/ })).max(20)),
  properties: field(z.array(ComponentProperty)),
  variants: field(z.array(Variant)),
});

export const Asset = z.strictObject({
  ...entity,
  mediaType: z.enum(["image/svg+xml", "image/png", "image/jpeg", "image/webp", "font/woff2"]),
  byteSize: z.number().int().nonnegative(),
  checksumSha256: z.string().regex(/^[0-9a-f]{64}$/),
  /** Key of the bytes within the snapshot. Never a remote URL to be fetched at render time. */
  fileKey: Key,
});

export const Relationship = z.strictObject({
  type: z.enum(["contains", "instance-of", "uses-token", "uses-asset"]),
  fromId: Key,
  toId: Key,
});

export const ImportWarning = z.strictObject({
  code: z.string().regex(/^[a-z0-9-]+$/),
  severity: z.enum(["info", "warning", "error"]),
  message: Text,
  entityId: Key.optional(),
});

export const DesignSystemDocument = z
  .strictObject({
    schemaVersion: z.literal(CANONICAL_SCHEMA_VERSION),
    metadata: z.strictObject({
      name: Name,
      description: field(Text),
      sourceVersion: field(z.string()),
      lastModifiedAt: field(z.iso.datetime({ offset: true })),
    }),
    source: z.strictObject({
      adapterId: Key,
      adapterVersion: Key,
      externalId: Key,
      capturedAt: z.iso.datetime({ offset: true }),
    }),
    pages: z.array(Page),
    components: z.array(Component),
    tokens: z.array(Token),
    assets: z.array(Asset),
    relationships: z.array(Relationship),
    warnings: z.array(ImportWarning),
  })
  .superRefine((doc, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    const available = <T>(f: { status: string; value?: T[] }): T[] =>
      f.status === "available" ? (f.value ?? []) : [];

    // Ids are unique across the whole document, so relationships are unambiguous.
    const seen = new Set<string>();
    const all = [
      ...doc.pages,
      ...doc.components,
      ...doc.components.flatMap((c) => [
        ...available<z.infer<typeof ComponentProperty>>(c.properties),
        ...available<z.infer<typeof Variant>>(c.variants),
      ]),
      ...doc.tokens,
      ...doc.assets,
    ];
    for (const { id } of all) {
      if (seen.has(id)) fail(`duplicate id: ${id}`);
      seen.add(id);
    }

    const parentOf = new Map(doc.pages.map((p) => [p.id, p.parentId]));
    for (const page of doc.pages) {
      if (page.parentId !== null && !parentOf.has(page.parentId)) {
        fail(`page ${page.id} has a missing parent`);
      }
      const visited = new Set([page.id]);
      for (let next = page.parentId; next; next = parentOf.get(next) ?? null) {
        if (visited.has(next)) {
          fail(`page ${page.id} is part of a cycle`);
          break;
        }
        visited.add(next);
      }
    }

    for (const component of doc.components) {
      if (component.pageId !== null && !parentOf.has(component.pageId)) {
        fail(`component ${component.id} is on a missing page`);
      }
      if (
        component.previewAssetId !== null &&
        !doc.assets.some((a) => a.id === component.previewAssetId)
      ) {
        fail(`component ${component.id} has a missing preview asset`);
      }
      const variants = available<z.infer<typeof Variant>>(component.variants);
      if (component.kind === "component" && variants.length > 0) {
        fail(`component ${component.id} has variants but is not a component set`);
      }
      const properties = new Set(
        available<z.infer<typeof ComponentProperty>>(component.properties).map((p) => p.id),
      );
      for (const variant of variants) {
        for (const propertyId of Object.keys(variant.propertyValues)) {
          if (!properties.has(propertyId)) {
            fail(`variant ${variant.id} refers to an unknown property: ${propertyId}`);
          }
        }
      }
    }

    // Aliases must resolve to a token of the same type and must terminate.
    const tokens = new Map(doc.tokens.map((t) => [t.id, t]));
    const aliasTargets = (id: string) =>
      (tokens.get(id)?.values ?? []).flatMap((v) =>
        v.value.kind === "alias" ? [v.value.tokenId] : [],
      );
    const state = new Map<string, "visiting" | "done">();
    const hasCycle = (id: string): boolean => {
      if (state.get(id) === "done") return false;
      if (state.get(id) === "visiting") return true;
      state.set(id, "visiting");
      const cyclic = aliasTargets(id).some(hasCycle);
      state.set(id, "done");
      return cyclic;
    };
    for (const token of doc.tokens) {
      for (const target of aliasTargets(token.id)) {
        const found = tokens.get(target);
        if (!found) fail(`token ${token.id} aliases a missing token`);
        else if (found.type !== token.type) fail(`token ${token.id} aliases a different type`);
      }
      if (hasCycle(token.id)) fail(`token ${token.id} is part of an alias cycle`);
    }

    for (const { fromId, toId } of doc.relationships) {
      if (!seen.has(fromId) || !seen.has(toId))
        fail(`relationship ${fromId} → ${toId} is dangling`);
    }
  });

export type DesignSystemDocument = z.infer<typeof DesignSystemDocument>;
export type Component = z.infer<typeof Component>;
export type Token = z.infer<typeof Token>;
export type Asset = z.infer<typeof Asset>;
export type Variant = z.infer<typeof Variant>;
export type ComponentProperty = z.infer<typeof ComponentProperty>;
export type ImportWarning = z.infer<typeof ImportWarning>;
