import { createHash } from "node:crypto";
import { UPLOAD_LIMITS } from "@/lib/security/limits";
import {
  CANONICAL_SCHEMA_VERSION,
  type Asset,
  type Component,
  type DesignSystemDocument,
  type ImportWarning,
  type Token,
} from "@/modules/canonical";
import type { FigmaExportPackage, PackageComponent, PackageToken } from "./package";

export const FIGMA_ADAPTER_ID = "figma-plugin";
export const FIGMA_ADAPTER_VERSION = "1.0.0";

type TokenValue = PackageToken["values"][number]["value"];
type CanonicalType = Token["type"];

const available = <T>(value: T) => ({ status: "available" as const, value });
const unavailable = (reason: string) => ({ status: "unavailable" as const, reason });
const px = (value: number) => ({ value, unit: "px" as const });

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** The stable identity of the file this package came from. See `source.fileKey`. */
export function sourceKeyOf(pkg: FigmaExportPackage): string {
  const { fileKey, documodeFileId, fileName } = pkg.source;
  return fileKey ?? documodeFileId ?? `name:${fileName}`;
}

/** Decoded preview images by key. Only well-formed PNGs within the size limit are returned. */
export function readPackageFiles(pkg: FigmaExportPackage): {
  files: Map<string, Uint8Array>;
  problems: { key: string; reason: string }[];
} {
  const files = new Map<string, Uint8Array>();
  const problems: { key: string; reason: string }[] = [];
  for (const [key, file] of Object.entries(pkg.files)) {
    const bytes = new Uint8Array(Buffer.from(file.data, "base64"));
    if (bytes.length === 0) problems.push({ key, reason: "the image is empty" });
    else if (bytes.length > UPLOAD_LIMITS.assetFileBytes) {
      problems.push({ key, reason: "the image is larger than 10 MiB" });
    } else if (!PNG_SIGNATURE.every((byte, i) => bytes[i] === byte)) {
      problems.push({ key, reason: "the file is not a PNG image" });
    } else files.set(key, bytes);
  }
  return { files, problems };
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// ── Tokens ──────────────────────────────────────────────────────────────

const DIMENSION_SCOPES = [
  "WIDTH_HEIGHT",
  "CORNER_RADIUS",
  "STROKE_FLOAT",
  "FONT_SIZE",
  "LINE_HEIGHT",
  "LETTER_SPACING",
  "PARAGRAPH_SPACING",
  "PARAGRAPH_INDENT",
];

function literalType(token: PackageToken, value: TokenValue): CanonicalType | null {
  switch (value.kind) {
    case "color":
      return "color";
    case "float": {
      const scopes = token.scopes ?? [];
      if (scopes.includes("GAP")) return "spacing";
      return scopes.some((scope) => DIMENSION_SCOPES.includes(scope)) ? "dimension" : "number";
    }
    case "string":
      return "string";
    case "boolean":
      return "boolean";
    case "typography":
      return "typography";
    case "effects":
      return "effect";
    case "alias":
      return null;
  }
}

function literalOf(type: CanonicalType, value: TokenValue): unknown {
  switch (value.kind) {
    case "color":
      return {
        colorSpace: "srgb",
        r: value.color.r,
        g: value.color.g,
        b: value.color.b,
        alpha: value.color.a,
      };
    case "float":
      return type === "spacing" || type === "dimension" ? px(value.value) : value.value;
    case "string":
    case "boolean":
      return value.value;
    case "typography": {
      const measure = (m: { unit: string; value?: number | undefined }, what: string) =>
        m.unit === "AUTO" || m.value === undefined
          ? unavailable(`${what} is set to automatic in the source file.`)
          : available(
              m.unit === "PERCENT" ? { value: m.value, unit: "percent" as const } : px(m.value),
            );
      return {
        fontFamily: available(value.fontFamily),
        fontWeight: available(value.fontStyle),
        fontSize: available(px(value.fontSize)),
        lineHeight: measure(value.lineHeight, "Line height"),
        letterSpacing: measure(value.letterSpacing, "Letter spacing"),
      };
    }
    case "effects":
      return value.effects.map((effect) =>
        "color" in effect
          ? {
              kind: effect.type === "DROP_SHADOW" ? "drop-shadow" : "inner-shadow",
              color: {
                colorSpace: "srgb",
                r: effect.color.r,
                g: effect.color.g,
                b: effect.color.b,
                alpha: effect.color.a,
              },
              offsetX: px(effect.offsetX),
              offsetY: px(effect.offsetY),
              blur: px(effect.radius),
              spread:
                effect.spread === undefined
                  ? unavailable("The source file does not record a spread.")
                  : available(px(effect.spread)),
            }
          : {
              kind: effect.type === "LAYER_BLUR" ? "layer-blur" : "background-blur",
              radius: px(effect.radius),
            },
      );
    case "alias":
      throw new Error("aliases have no literal");
  }
}

function normaliseTokens(pkg: FigmaExportPackage, warnings: ImportWarning[]): Token[] {
  const byId = new Map(pkg.tokens.map((token) => [token.id, token]));
  const type = new Map<string, CanonicalType>();
  const unsupported = new Map<string, string>(); // id → reason

  // Literal types first, then types inherited through aliases.
  for (const token of pkg.tokens) {
    const types = new Set(
      token.values.flatMap((v) => {
        const t = literalType(token, v.value);
        return t ? [t] : [];
      }),
    );
    if (types.size > 1) unsupported.set(token.id, "its modes hold different kinds of value");
    else if (types.size === 1) type.set(token.id, [...types][0]!);
  }
  const resolve = (id: string, seen: Set<string>): CanonicalType | null => {
    if (type.has(id)) return type.get(id)!;
    const token = byId.get(id);
    if (!token || seen.has(id) || unsupported.has(id)) return null;
    seen.add(id);
    for (const { value } of token.values) {
      if (value.kind === "alias") {
        const found = resolve(value.tokenId, seen);
        if (found) return found;
      }
    }
    return null;
  };
  for (const token of pkg.tokens) {
    if (!type.has(token.id) && !unsupported.has(token.id)) {
      const found = resolve(token.id, new Set());
      if (found) type.set(token.id, found);
      else unsupported.set(token.id, "it refers to a token that is not in this file, or to itself");
    }
  }

  // Aliases must point at an existing token of the same type that is itself supported.
  for (let changed = true; changed;) {
    changed = false;
    for (const token of pkg.tokens) {
      if (unsupported.has(token.id)) continue;
      for (const { value } of token.values) {
        if (value.kind !== "alias") continue;
        const target = byId.get(value.tokenId);
        const bad =
          !target ||
          unsupported.has(target.id) ||
          type.get(target.id) !== type.get(token.id) ||
          value.tokenId === token.id;
        if (bad) {
          unsupported.set(token.id, "it refers to a token that is missing or of another kind");
          changed = true;
          break;
        }
      }
    }
  }
  // Alias cycles.
  const state = new Map<string, "visiting" | "done">();
  const cyclic = new Set<string>();
  const visit = (id: string, path: string[]): void => {
    if (state.get(id) === "done" || unsupported.has(id)) return;
    if (state.get(id) === "visiting") {
      for (const member of path.slice(path.indexOf(id))) cyclic.add(member);
      return;
    }
    state.set(id, "visiting");
    for (const { value } of byId.get(id)!.values) {
      if (value.kind === "alias") visit(value.tokenId, [...path, id]);
    }
    state.set(id, "done");
  };
  for (const token of pkg.tokens) visit(token.id, []);
  for (const id of cyclic) unsupported.set(id, "it is part of a cycle of aliases");

  let guessed = 0;
  const tokens = pkg.tokens.map((token): Token => {
    const reason = unsupported.get(token.id);
    const base = {
      id: token.id,
      name: token.name,
      provenance: { externalId: token.id },
      groupPath: token.groupPath,
      description: token.description
        ? available(token.description)
        : unavailable("No description in the source file."),
      codeSyntax:
        token.codeSyntax && Object.keys(token.codeSyntax).length > 0
          ? available({
              ...(token.codeSyntax.WEB ? { web: token.codeSyntax.WEB } : {}),
              ...(token.codeSyntax.ANDROID ? { android: token.codeSyntax.ANDROID } : {}),
              ...(token.codeSyntax.iOS ? { ios: token.codeSyntax.iOS } : {}),
            })
          : unavailable("No code syntax in the source file."),
    };
    if (reason) {
      warnings.push({
        code: "token-kept-unsupported",
        severity: "warning",
        message: `Token “${token.name}” is kept as raw data because ${reason}.`,
        entityId: token.id,
      });
      return {
        ...base,
        type: "unsupported",
        values: token.values.map((v) => ({
          mode: v.mode,
          value: { kind: "literal" as const, value: v.value as never },
        })),
      };
    }
    const t = type.get(token.id)!;
    if (token.origin === "variable" && token.values.some((v) => v.value.kind === "float")) {
      guessed += 1;
    }
    return {
      ...base,
      type: t,
      values: token.values.map((v) =>
        v.value.kind === "alias"
          ? { mode: v.mode, value: { kind: "alias" as const, tokenId: v.value.tokenId } }
          : { mode: v.mode, value: { kind: "literal" as const, value: literalOf(t, v.value) } },
      ),
    } as Token;
  });
  if (guessed > 0) {
    warnings.push({
      code: "number-variables-classified-by-scope",
      severity: "info",
      message:
        `${guessed} number variable${guessed === 1 ? "" : "s"} ` +
        "are classed as spacing or dimension only when their Figma scopes say so; otherwise they are plain numbers.",
    });
  }
  return tokens;
}

// ── Components ──────────────────────────────────────────────────────────

const PROPERTY_TYPE = {
  VARIANT: "variant",
  BOOLEAN: "boolean",
  TEXT: "text",
  INSTANCE_SWAP: "instance-swap",
} as const;

function normaliseComponent(
  component: PackageComponent,
  includedPages: Set<string>,
  assetIdFor: (key: string | null) => string | null,
  warnings: ImportWarning[],
): Component {
  const propertyId = (key: string) => `${component.id}#prop:${key}`;
  const knownKeys = new Set(component.properties.map((p) => p.id));
  const links: string[] = [];
  for (const link of component.links) {
    if (URL.canParse(link) && new URL(link).protocol === "https:") links.push(link);
    else {
      warnings.push({
        code: "link-skipped",
        severity: "info",
        message: `A documentation link on “${component.name}” was skipped because it is not an https address.`,
        entityId: component.id,
      });
    }
  }

  return {
    id: component.id,
    name: component.name,
    provenance: { externalId: component.id },
    kind: component.kind,
    pageId: component.pageId && includedPages.has(component.pageId) ? component.pageId : null,
    description: component.description?.trim()
      ? available(component.description)
      : unavailable("No description in the source file."),
    size: component.size ? available(component.size) : unavailable("The source file gave no size."),
    previewAssetId: assetIdFor(component.previewFile),
    links: available(links),
    properties: available(
      component.properties.map((property) => ({
        id: propertyId(property.id),
        name: property.name,
        provenance: { externalId: property.id },
        type: PROPERTY_TYPE[property.type],
        defaultValue:
          property.defaultValue === null
            ? unavailable("No default value in the source file.")
            : available(property.defaultValue),
        options: property.options
          ? available(property.options)
          : unavailable("Not a choice property."),
      })),
    ),
    variants: available(
      component.variants.map((variant) => ({
        id: variant.id,
        name: variant.name,
        provenance: { externalId: variant.id },
        propertyValues: Object.fromEntries(
          Object.entries(variant.propertyValues).flatMap(([key, value]) =>
            knownKeys.has(key) ? [[propertyId(key), value]] : [],
          ),
        ),
        size: variant.size ? available(variant.size) : unavailable("The source file gave no size."),
      })),
    ),
  };
}

export function normalisePackage(pkg: FigmaExportPackage): DesignSystemDocument {
  const warnings: ImportWarning[] = pkg.warnings.map((w) => ({ ...w }));
  const included = pkg.pages.filter((page) => page.included);
  const includedIds = new Set(included.map((page) => page.id));

  // Preview images become assets, but only well-formed ones.
  const { files, problems } = readPackageFiles(pkg);
  const assets: Asset[] = [];
  const assetIds = new Map<string, string>();
  const componentOfFile = new Map(
    pkg.components.flatMap((c) => (c.previewFile ? [[c.previewFile, c] as const] : [])),
  );
  for (const [key, bytes] of files) {
    const owner = componentOfFile.get(key);
    if (!owner) continue;
    const id = `asset:${key}`;
    assetIds.set(key, id);
    assets.push({
      id,
      name: `${owner.name} preview`,
      provenance: { externalId: key },
      mediaType: "image/png",
      byteSize: bytes.length,
      checksumSha256: sha256(bytes),
      fileKey: key,
    });
  }
  for (const { key, reason } of problems) {
    warnings.push({
      code: "preview-rejected",
      severity: "warning",
      message: `A preview image was not imported because ${reason}.`,
      entityId: componentOfFile.get(key)?.id,
    });
  }
  const assetIdFor = (key: string | null) => (key ? (assetIds.get(key) ?? null) : null);

  const tokens = normaliseTokens(pkg, warnings);
  const tokenIds = new Set(tokens.map((token) => token.id));
  const componentIds = new Set(pkg.components.map((component) => component.id));

  const components = pkg.components.map((component) =>
    normaliseComponent(component, includedIds, assetIdFor, warnings),
  );

  const relationships: DesignSystemDocument["relationships"] = [];
  let droppedTokens = 0;
  let droppedInstances = 0;
  for (const component of pkg.components) {
    if (component.pageId && includedIds.has(component.pageId)) {
      relationships.push({ type: "contains", fromId: component.pageId, toId: component.id });
    }
    for (const id of new Set(component.tokenIds)) {
      if (tokenIds.has(id))
        relationships.push({ type: "uses-token", fromId: component.id, toId: id });
      else droppedTokens += 1;
    }
    for (const id of new Set(component.instanceOfIds)) {
      if (id === component.id) continue;
      if (componentIds.has(id))
        relationships.push({ type: "instance-of", fromId: component.id, toId: id });
      else droppedInstances += 1;
    }
    const asset = assetIdFor(component.previewFile);
    if (asset) relationships.push({ type: "uses-asset", fromId: component.id, toId: asset });
  }
  if (droppedTokens > 0) {
    warnings.push({
      code: "references-outside-file",
      severity: "info",
      message: `${droppedTokens} use${droppedTokens === 1 ? "" : "s"} of a variable or style from another file (such as a library) were not recorded, because that token is not in this export.`,
    });
  }
  if (droppedInstances > 0) {
    warnings.push({
      code: "instances-outside-file",
      severity: "info",
      message: `${droppedInstances} nested component${droppedInstances === 1 ? "" : "s"} that live in another file or page were not recorded.`,
    });
  }

  // Everything the plugin reported as unreadable stays visible in the import summary.
  for (const gap of pkg.unsupported) {
    warnings.push({
      code: "unsupported-property",
      severity: "info",
      message: `${gap.property}: ${gap.reason}`,
      ...(gap.entityId ? { entityId: gap.entityId } : {}),
    });
  }

  return {
    schemaVersion: CANONICAL_SCHEMA_VERSION,
    metadata: {
      name: pkg.source.fileName,
      description: unavailable("Figma files have no description."),
      sourceVersion: unavailable("The plugin cannot read a file version."),
      lastModifiedAt: unavailable("The plugin cannot read when the file last changed."),
    },
    source: {
      adapterId: FIGMA_ADAPTER_ID,
      adapterVersion: FIGMA_ADAPTER_VERSION,
      externalId: sourceKeyOf(pkg),
      capturedAt: pkg.extractedAt,
    },
    pages: included.map((page, order) => ({
      id: page.id,
      name: page.name,
      provenance: { externalId: page.id },
      parentId: null,
      order,
    })),
    components,
    tokens,
    assets,
    relationships,
    warnings,
  };
}
