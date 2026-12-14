import { z } from "zod";

/**
 * The DocuMode Figma export package, version 1. Written by the plugin in `figma-plugin/`, read
 * here. It is Figma-shaped on purpose: all translation into the canonical model happens in
 * `normalise.ts`, so the plugin stays simple and a package can be re-processed later.
 *
 * Rules: unknown keys are rejected (nothing slips through unreviewed); every limit is explicit;
 * a fact the plugin could not read is reported in `unsupported` or `warnings`, never omitted.
 */
export const FIGMA_PACKAGE_FORMAT = "documode.figma-export";
export const FIGMA_PACKAGE_VERSION = "1.0.0";

const Id = z.string().min(1).max(200);
const Name = z.string().min(1).max(500);
const Text = z.string().max(20_000);
const Channel = z.number().min(0).max(1);
const Px = z.number().finite().min(-100_000).max(100_000);

const Rgba = z.strictObject({ r: Channel, g: Channel, b: Channel, a: Channel });
const Measure = z.strictObject({
  unit: z.enum(["PIXELS", "PERCENT", "AUTO"]),
  value: Px.optional(),
});

const Effect = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.enum(["DROP_SHADOW", "INNER_SHADOW"]),
    color: Rgba,
    offsetX: Px,
    offsetY: Px,
    radius: Px.min(0),
    spread: Px.optional(),
  }),
  z.strictObject({ type: z.enum(["LAYER_BLUR", "BACKGROUND_BLUR"]), radius: Px.min(0) }),
]);

/** A token's value in one mode: a literal, or an alias of another token by id. */
export const TokenValue = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("color"), color: Rgba }),
  z.strictObject({ kind: z.literal("float"), value: z.number().finite() }),
  z.strictObject({ kind: z.literal("string"), value: Text }),
  z.strictObject({ kind: z.literal("boolean"), value: z.boolean() }),
  z.strictObject({
    kind: z.literal("typography"),
    fontFamily: z.string().min(1).max(200),
    fontStyle: z.string().min(1).max(200),
    fontSize: Px.positive(),
    lineHeight: Measure,
    letterSpacing: Measure,
  }),
  z.strictObject({ kind: z.literal("effects"), effects: z.array(Effect).min(1).max(20) }),
  z.strictObject({ kind: z.literal("alias"), tokenId: Id }),
]);

const PackageToken = z.strictObject({
  id: Id,
  name: Name,
  origin: z.enum(["variable", "paint-style", "text-style", "effect-style"]),
  /** The variable collection, or the style folder. */
  groupPath: z.array(Name).max(20),
  description: Text.nullable(),
  /** Variable scopes as Figma reports them, e.g. "GAP". Null when not applicable. */
  scopes: z.array(z.string().max(60)).max(40).nullable(),
  codeSyntax: z
    .strictObject({
      WEB: z.string().max(500).optional(),
      ANDROID: z.string().max(500).optional(),
      iOS: z.string().max(500).optional(),
    })
    .nullable(),
  values: z
    .array(z.strictObject({ mode: Name, value: TokenValue }))
    .min(1)
    .max(40),
});

const PackageProperty = z.strictObject({
  /** The definition key, e.g. "Size" or "Label#12:3". */
  id: Id,
  name: Name,
  type: z.enum(["VARIANT", "BOOLEAN", "TEXT", "INSTANCE_SWAP"]),
  defaultValue: z.union([z.string().max(2000), z.boolean(), z.number()]).nullable(),
  options: z.array(z.string().max(500)).max(500).nullable(),
});

const Size = z.strictObject({ width: Px.min(0), height: Px.min(0) });

const PackageComponent = z.strictObject({
  id: Id,
  name: Name,
  kind: z.enum(["component", "component-set"]),
  pageId: Id.nullable(),
  description: Text.nullable(),
  size: Size.nullable(),
  links: z.array(z.string().max(2000)).max(20),
  /** Key into `files`, or null when no preview was captured. */
  previewFile: Id.nullable(),
  properties: z.array(PackageProperty).max(200),
  variants: z
    .array(
      z.strictObject({
        id: Id,
        name: Name,
        /** property id → chosen value */
        propertyValues: z.record(Id, z.string().max(500)),
        size: Size.nullable(),
      }),
    )
    .max(2_000),
  /** Ids of tokens (variables or styles) the component's layers use. */
  tokenIds: z.array(Id).max(2_000),
  /** Ids of other extracted components that appear inside this one as instances. */
  instanceOfIds: z.array(Id).max(2_000),
});

const PackageFile = z.strictObject({
  mediaType: z.literal("image/png"),
  encoding: z.literal("base64"),
  data: z.string().max(14_000_000),
});

export const PackageWarning = z.strictObject({
  code: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(80),
  severity: z.enum(["info", "warning", "error"]),
  message: Text,
  entityId: Id.optional(),
});

export const FigmaExportPackage = z.strictObject({
  format: z.literal(FIGMA_PACKAGE_FORMAT),
  schemaVersion: z.literal(FIGMA_PACKAGE_VERSION),
  extractedAt: z.iso.datetime({ offset: true }),
  generator: z.strictObject({ name: z.string().max(100), version: z.string().max(40) }),
  source: z.strictObject({
    /**
     * Stable identity of the file, best first: Figma's file key (only some plugins can read
     * it), a DocuMode id the plugin stored in the file, or null. Used to recognise the same
     * file on a later import.
     */
    fileKey: z.string().min(1).max(200).nullable(),
    documodeFileId: z.string().min(1).max(200).nullable(),
    fileName: Name,
    editorType: z.string().max(40),
    /** How the plugin was asked to read the file. */
    scope: z.enum(["file", "pages"]),
  }),
  pages: z.array(z.strictObject({ id: Id, name: Name, included: z.boolean() })).max(1_000),
  components: z.array(PackageComponent).max(5_000),
  tokens: z.array(PackageToken).max(20_000),
  files: z.record(Id, PackageFile),
  /** Things the plugin could not read or chose not to include, one entry per kind of gap. */
  unsupported: z
    .array(
      z.strictObject({
        entityId: Id.nullable(),
        property: z.string().min(1).max(200),
        reason: Text,
      }),
    )
    .max(5_000),
  warnings: z.array(PackageWarning).max(5_000),
});

export type FigmaExportPackage = z.infer<typeof FigmaExportPackage>;
export type PackageToken = z.infer<typeof PackageToken>;
export type PackageComponent = z.infer<typeof PackageComponent>;
