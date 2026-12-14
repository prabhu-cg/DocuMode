/**
 * Turns what the Figma Plugin API exposes into a DocuMode export package. Pure logic: it takes
 * Figma-shaped objects (the property names are Figma's own) and does no I/O except through the
 * helpers it is given, so it can be tested with plain objects. `code.ts` supplies the real ones.
 *
 * Principles:
 *  - Report, never hide: anything not read goes into `unsupported` or `warnings`.
 *  - Read only: this file never changes a document.
 *  - No network: the manifest allows none.
 */

export const PACKAGE_FORMAT = "documode.figma-export";
export const PACKAGE_VERSION = "1.0.0";
export const PLUGIN_VERSION = "1.0.0";

// ── Figma-shaped inputs ─────────────────────────────────────────────────

export interface RgbaLike {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface NodeLike {
  id: string;
  name: string;
  type: string;
  parent?: { id: string; type: string } | null;
  children?: readonly NodeLike[];
  boundVariables?: unknown;
  fills?: unknown;
  strokes?: unknown;
  effects?: unknown;
  fillStyleId?: unknown;
  strokeStyleId?: unknown;
  textStyleId?: unknown;
  effectStyleId?: unknown;
  getMainComponentAsync?: () => Promise<{
    id: string;
    parent?: { id: string; type: string } | null;
  } | null>;
}

export interface ComponentNodeLike extends NodeLike {
  description?: string;
  documentationLinks?: readonly { uri: string }[];
  width: number;
  height: number;
  componentPropertyDefinitions?: Record<
    string,
    { type: string; defaultValue?: unknown; variantOptions?: readonly string[] }
  >;
  defaultVariant?: ComponentNodeLike;
}

export interface PageInput {
  id: string;
  name: string;
  included: boolean;
  components: readonly ComponentNodeLike[];
}

export interface VariableInput {
  id: string;
  name: string;
  description?: string;
  resolvedType: string;
  scopes?: readonly string[];
  codeSyntax?: { WEB?: string; ANDROID?: string; iOS?: string };
  variableCollectionId: string;
  valuesByMode: Record<string, unknown>;
}

export interface CollectionInput {
  id: string;
  name: string;
  modes: readonly { modeId: string; name: string }[];
}

export interface StyleInput {
  id: string;
  name: string;
  description?: string;
  paints?: readonly unknown[];
  fontName?: { family: string; style: string };
  fontSize?: number;
  lineHeight?: { unit: string; value?: number };
  letterSpacing?: { unit: string; value?: number };
  effects?: readonly unknown[];
}

export interface ExtractInput {
  file: { name: string; fileKey: string | null; documodeFileId: string | null; editorType: string };
  pages: readonly PageInput[];
  collections: readonly CollectionInput[];
  variables: readonly VariableInput[];
  paintStyles: readonly StyleInput[];
  textStyles: readonly StyleInput[];
  effectStyles: readonly StyleInput[];
  options: { includePreviews: boolean; previewMaxSide: number; previewLimit: number };
  /** Exports one node as PNG bytes, at most `maxSide` pixels on its longest side where possible. */
  exportPng: (node: ComponentNodeLike, maxSide: number) => Promise<Uint8Array>;
  base64: (bytes: Uint8Array) => string;
  now: () => string;
  progress?: (message: string) => void;
}

// ── Output (mirrors the Zod schema in src/modules/integrations/adapters/figma-plugin) ───

type Measure = { unit: "PIXELS" | "PERCENT" | "AUTO"; value?: number };
type Effect =
  | {
      type: "DROP_SHADOW" | "INNER_SHADOW";
      color: { r: number; g: number; b: number; a: number };
      offsetX: number;
      offsetY: number;
      radius: number;
      spread?: number;
    }
  | { type: "LAYER_BLUR" | "BACKGROUND_BLUR"; radius: number };

export type TokenValue =
  | { kind: "color"; color: { r: number; g: number; b: number; a: number } }
  | { kind: "float"; value: number }
  | { kind: "string"; value: string }
  | { kind: "boolean"; value: boolean }
  | {
      kind: "typography";
      fontFamily: string;
      fontStyle: string;
      fontSize: number;
      lineHeight: Measure;
      letterSpacing: Measure;
    }
  | { kind: "effects"; effects: Effect[] }
  | { kind: "alias"; tokenId: string };

export interface ExportToken {
  id: string;
  name: string;
  origin: "variable" | "paint-style" | "text-style" | "effect-style";
  groupPath: string[];
  description: string | null;
  scopes: string[] | null;
  codeSyntax: { WEB?: string; ANDROID?: string; iOS?: string } | null;
  values: { mode: string; value: TokenValue }[];
}

export interface ExportComponent {
  id: string;
  name: string;
  kind: "component" | "component-set";
  pageId: string | null;
  description: string | null;
  size: { width: number; height: number } | null;
  links: string[];
  previewFile: string | null;
  properties: {
    id: string;
    name: string;
    type: "VARIANT" | "BOOLEAN" | "TEXT" | "INSTANCE_SWAP";
    defaultValue: string | boolean | number | null;
    options: string[] | null;
  }[];
  variants: {
    id: string;
    name: string;
    propertyValues: Record<string, string>;
    size: { width: number; height: number } | null;
  }[];
  tokenIds: string[];
  instanceOfIds: string[];
}

export interface Warning {
  code: string;
  severity: "info" | "warning" | "error";
  message: string;
  entityId?: string;
}

export interface ExportPackage {
  format: typeof PACKAGE_FORMAT;
  schemaVersion: typeof PACKAGE_VERSION;
  extractedAt: string;
  generator: { name: string; version: string };
  source: {
    fileKey: string | null;
    documodeFileId: string | null;
    fileName: string;
    editorType: string;
    scope: "file" | "pages";
  };
  pages: { id: string; name: string; included: boolean }[];
  components: ExportComponent[];
  tokens: ExportToken[];
  files: Record<string, { mediaType: "image/png"; encoding: "base64"; data: string }>;
  unsupported: { entityId: string | null; property: string; reason: string }[];
  warnings: Warning[];
}

// ── Helpers ─────────────────────────────────────────────────────────────

const MAX_NODES_PER_COMPONENT = 5_000;
const MAX_INSTANCE_LOOKUPS = 500;
const MAX_PREVIEW_BYTES = 1_500_000;
const MAX_TOTAL_PREVIEW_BYTES = 30_000_000;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const num = (value: unknown, fallback = 0): number =>
  typeof value === "number" && isFinite(value) ? value : fallback;

const rgba = (c: RgbaLike, opacity = 1) => ({ r: c.r, g: c.g, b: c.b, a: num(c.a, 1) * opacity });

function splitPath(name: string): { groupPath: string[]; leaf: string } {
  const parts = name
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  const leaf = parts.pop() ?? name;
  return { groupPath: parts, leaf };
}

function measure(value: { unit: string; value?: number } | undefined): Measure {
  if (!value || value.unit === "AUTO") return { unit: "AUTO" };
  return {
    unit: value.unit === "PERCENT" ? "PERCENT" : "PIXELS",
    ...(typeof value.value === "number" ? { value: value.value } : {}),
  };
}

/** Variable aliases anywhere inside a `boundVariables` object, however deeply Figma nests them. */
export function collectAliasIds(value: unknown, into: Set<string>, depth = 0): void {
  if (depth > 5 || !isObject(value)) return;
  if (Array.isArray(value)) {
    for (const item of value) collectAliasIds(item, into, depth + 1);
    return;
  }
  if (value.type === "VARIABLE_ALIAS" && typeof value.id === "string") {
    into.add(value.id);
    return;
  }
  for (const child of Object.values(value)) collectAliasIds(child, into, depth + 1);
}

function collectFromPaints(paints: unknown, into: Set<string>): void {
  if (!Array.isArray(paints)) return;
  for (const paint of paints) {
    if (isObject(paint)) collectAliasIds(paint.boundVariables, into);
  }
}

export interface Usage {
  tokenIds: string[];
  instanceOfIds: string[];
  truncated: boolean;
}

/** Walks one component's layers for the variables, styles and nested components it uses. */
export async function collectUsage(root: NodeLike): Promise<Usage> {
  const tokenIds = new Set<string>();
  const instanceOfIds = new Set<string>();
  let visited = 0;
  let lookups = 0;
  let truncated = false;
  const stack: NodeLike[] = [root];

  while (stack.length > 0) {
    const node = stack.pop()!;
    if (++visited > MAX_NODES_PER_COMPONENT) {
      truncated = true;
      break;
    }
    collectAliasIds(node.boundVariables, tokenIds);
    collectFromPaints(node.fills, tokenIds);
    collectFromPaints(node.strokes, tokenIds);
    collectFromPaints(node.effects, tokenIds);
    for (const styleId of [
      node.fillStyleId,
      node.strokeStyleId,
      node.textStyleId,
      node.effectStyleId,
    ]) {
      if (typeof styleId === "string" && styleId !== "") tokenIds.add(styleId);
    }

    if (node.type === "INSTANCE" && node.getMainComponentAsync && lookups < MAX_INSTANCE_LOOKUPS) {
      lookups += 1;
      try {
        const main = await node.getMainComponentAsync();
        if (main) {
          instanceOfIds.add(main.parent?.type === "COMPONENT_SET" ? main.parent.id : main.id);
        }
      } catch {
        // A component from a library that cannot be read: it is simply not recorded.
      }
    }
    if (node.children) for (const child of node.children) stack.push(child);
  }
  return { tokenIds: [...tokenIds], instanceOfIds: [...instanceOfIds], truncated };
}

// ── Tokens ──────────────────────────────────────────────────────────────

function variableValue(raw: unknown, resolvedType: string): TokenValue | null {
  if (isObject(raw) && raw.type === "VARIABLE_ALIAS" && typeof raw.id === "string") {
    return { kind: "alias", tokenId: raw.id };
  }
  switch (resolvedType) {
    case "COLOR":
      return isObject(raw) && typeof raw.r === "number"
        ? { kind: "color", color: rgba(raw as unknown as RgbaLike) }
        : null;
    case "FLOAT":
      return typeof raw === "number" && isFinite(raw) ? { kind: "float", value: raw } : null;
    case "STRING":
      return typeof raw === "string" ? { kind: "string", value: raw.slice(0, 20_000) } : null;
    case "BOOLEAN":
      return typeof raw === "boolean" ? { kind: "boolean", value: raw } : null;
    default:
      return null;
  }
}

function effectsOf(raw: readonly unknown[] | undefined): { effects: Effect[]; skipped: string[] } {
  const effects: Effect[] = [];
  const skipped: string[] = [];
  for (const effect of raw ?? []) {
    if (!isObject(effect) || effect.visible === false) continue;
    const type = effect.type;
    if ((type === "DROP_SHADOW" || type === "INNER_SHADOW") && isObject(effect.color)) {
      const offset = isObject(effect.offset) ? effect.offset : {};
      effects.push({
        type,
        color: rgba(effect.color as unknown as RgbaLike),
        offsetX: num(offset.x),
        offsetY: num(offset.y),
        radius: Math.max(0, num(effect.radius)),
        ...(typeof effect.spread === "number" ? { spread: effect.spread } : {}),
      });
    } else if (type === "LAYER_BLUR" || type === "BACKGROUND_BLUR") {
      effects.push({ type, radius: Math.max(0, num(effect.radius)) });
    } else skipped.push(String(type));
  }
  return { effects, skipped };
}

function buildTokens(input: ExtractInput, report: Report): ExportToken[] {
  const tokens: ExportToken[] = [];
  const collections = new Map(input.collections.map((c) => [c.id, c]));

  for (const variable of input.variables) {
    const collection = collections.get(variable.variableCollectionId);
    const modeName = (modeId: string) =>
      collection?.modes.find((mode) => mode.modeId === modeId)?.name ?? modeId;
    const { groupPath, leaf } = splitPath(variable.name);
    const values: ExportToken["values"] = [];
    for (const [modeId, raw] of Object.entries(variable.valuesByMode)) {
      const value = variableValue(raw, variable.resolvedType);
      if (value) values.push({ mode: modeName(modeId), value });
      else {
        report.unsupported(
          variable.id,
          `variable “${variable.name}”`,
          `Its value in mode “${modeName(modeId)}” (${variable.resolvedType}) could not be read.`,
        );
      }
    }
    if (values.length === 0) continue;
    const syntax = variable.codeSyntax;
    tokens.push({
      id: variable.id,
      name: leaf,
      origin: "variable",
      groupPath: [...(collection ? [collection.name] : []), ...groupPath],
      description: variable.description?.trim() || null,
      scopes: variable.scopes ? [...variable.scopes] : null,
      codeSyntax: syntax && Object.keys(syntax).length > 0 ? { ...syntax } : null,
      values,
    });
  }

  let skippedPaints = 0;
  for (const style of input.paintStyles) {
    const paints = (style.paints ?? []).filter((p) => !isObject(p) || p.visible !== false);
    const paint = paints[0];
    if (paints.length === 1 && isObject(paint) && paint.type === "SOLID" && isObject(paint.color)) {
      const { groupPath, leaf } = splitPath(style.name);
      tokens.push({
        id: style.id,
        name: leaf,
        origin: "paint-style",
        groupPath,
        description: style.description?.trim() || null,
        scopes: null,
        codeSyntax: null,
        values: [
          {
            mode: "default",
            value: {
              kind: "color",
              color: rgba(paint.color as unknown as RgbaLike, num(paint.opacity, 1)),
            },
          },
        ],
      });
    } else skippedPaints += 1;
  }
  if (skippedPaints > 0) {
    report.unsupported(
      null,
      "paint styles",
      `${skippedPaints} colour style${skippedPaints === 1 ? "" : "s"} use gradients, images or several fills; only single solid colours are exported.`,
    );
  }

  for (const style of input.textStyles) {
    if (!style.fontName || typeof style.fontSize !== "number") continue;
    const { groupPath, leaf } = splitPath(style.name);
    tokens.push({
      id: style.id,
      name: leaf,
      origin: "text-style",
      groupPath,
      description: style.description?.trim() || null,
      scopes: null,
      codeSyntax: null,
      values: [
        {
          mode: "default",
          value: {
            kind: "typography",
            fontFamily: style.fontName.family,
            fontStyle: style.fontName.style,
            fontSize: style.fontSize,
            lineHeight: measure(style.lineHeight),
            letterSpacing: measure(style.letterSpacing ?? { unit: "PERCENT", value: 0 }),
          },
        },
      ],
    });
  }

  const skippedEffects = new Set<string>();
  for (const style of input.effectStyles) {
    const { effects, skipped } = effectsOf(style.effects);
    skipped.forEach((kind) => skippedEffects.add(kind));
    if (effects.length === 0) continue;
    const { groupPath, leaf } = splitPath(style.name);
    tokens.push({
      id: style.id,
      name: leaf,
      origin: "effect-style",
      groupPath,
      description: style.description?.trim() || null,
      scopes: null,
      codeSyntax: null,
      values: [{ mode: "default", value: { kind: "effects", effects } }],
    });
  }
  if (skippedEffects.size > 0) {
    report.unsupported(
      null,
      "effects",
      `Effect types not exported: ${[...skippedEffects].join(", ")}.`,
    );
  }
  return tokens;
}

// ── Components ──────────────────────────────────────────────────────────

const PROPERTY_TYPES = ["VARIANT", "BOOLEAN", "TEXT", "INSTANCE_SWAP"] as const;

function parseVariantName(name: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const pair of name.split(",")) {
    const at = pair.indexOf("=");
    if (at > 0) values[pair.slice(0, at).trim()] = pair.slice(at + 1).trim();
  }
  return values;
}

const sizeOf = (node: { width: number; height: number } | undefined) =>
  node && isFinite(node.width) && isFinite(node.height)
    ? { width: Math.round(node.width * 100) / 100, height: Math.round(node.height * 100) / 100 }
    : null;

class Report {
  readonly gaps: ExportPackage["unsupported"] = [];
  readonly warnings: Warning[] = [];
  private readonly seen = new Set<string>();

  unsupported(entityId: string | null, property: string, reason: string): void {
    const key = `${entityId}|${property}|${reason}`;
    if (this.seen.has(key) || this.gaps.length >= 1_000) return;
    this.seen.add(key);
    this.gaps.push({ entityId, property, reason });
  }

  warn(code: string, severity: Warning["severity"], message: string, entityId?: string): void {
    if (this.warnings.length < 1_000) {
      this.warnings.push({ code, severity, message, ...(entityId ? { entityId } : {}) });
    }
  }
}

export async function buildPackage(input: ExtractInput): Promise<ExportPackage> {
  const report = new Report();
  const say = input.progress ?? (() => undefined);
  const included = input.pages.filter((page) => page.included);

  say("Reading variables and styles…");
  const tokens = buildTokens(input, report);

  const components: ExportComponent[] = [];
  const files: ExportPackage["files"] = {};
  let previewBytes = 0;
  let previewCount = 0;
  let previewsSkipped = 0;
  const seenComponents = new Set<string>();

  for (const page of included) {
    say(`Reading page “${page.name}”…`);
    for (const node of page.components) {
      // A variant is part of its set, not a component of its own.
      if (node.type === "COMPONENT" && node.parent?.type === "COMPONENT_SET") continue;
      if (seenComponents.has(node.id)) continue;
      seenComponents.add(node.id);

      const isSet = node.type === "COMPONENT_SET";
      const variantNodes = isSet
        ? (node.children ?? []).filter(
            (child): child is ComponentNodeLike => child.type === "COMPONENT",
          )
        : [];

      let definitions: NonNullable<ComponentNodeLike["componentPropertyDefinitions"]> = {};
      try {
        definitions = node.componentPropertyDefinitions ?? {};
      } catch {
        report.unsupported(
          node.id,
          `properties of “${node.name}”`,
          "Figma did not allow reading its property definitions.",
        );
      }
      const properties: ExportComponent["properties"] = [];
      for (const [key, definition] of Object.entries(definitions)) {
        const type = PROPERTY_TYPES.find((t) => t === definition.type);
        if (!type) {
          report.unsupported(
            node.id,
            `property “${key}” of “${node.name}”`,
            `Property type ${definition.type} is not supported.`,
          );
          continue;
        }
        const dv = definition.defaultValue;
        properties.push({
          id: key,
          name: key.replace(/#\d+:\d+$/, ""),
          type,
          defaultValue:
            typeof dv === "string" || typeof dv === "boolean" || typeof dv === "number" ? dv : null,
          options:
            type === "VARIANT" && definition.variantOptions ? [...definition.variantOptions] : null,
        });
      }

      const usage = await collectUsage(node);
      if (usage.truncated) {
        report.warn(
          "usage-truncated",
          "warning",
          `“${node.name}” has so many layers that only the first ${MAX_NODES_PER_COMPONENT} were scanned for tokens and nested components.`,
          node.id,
        );
      }

      // Preview: one variant's image. Exporting a whole set would draw every variant at once.
      let previewFile: string | null = null;
      if (input.options.includePreviews) {
        const target = isSet ? (node.defaultVariant ?? variantNodes[0]) : node;
        if (!target) previewsSkipped += 1;
        else if (
          previewCount >= input.options.previewLimit ||
          previewBytes >= MAX_TOTAL_PREVIEW_BYTES
        ) {
          previewsSkipped += 1;
        } else {
          try {
            const bytes = await input.exportPng(target, input.options.previewMaxSide);
            if (bytes.length > MAX_PREVIEW_BYTES) {
              previewsSkipped += 1;
              report.warn(
                "preview-too-large",
                "info",
                `The preview of “${node.name}” was left out because the image is too large.`,
                node.id,
              );
            } else {
              previewFile = `preview-${node.id.replace(/[^A-Za-z0-9]+/g, "-")}`;
              const data = input.base64(bytes);
              files[previewFile] = { mediaType: "image/png", encoding: "base64", data };
              previewBytes += data.length;
              previewCount += 1;
            }
          } catch {
            previewsSkipped += 1;
            report.warn(
              "preview-failed",
              "info",
              `A preview of “${node.name}” could not be exported.`,
              node.id,
            );
          }
        }
      }

      components.push({
        id: node.id,
        name: node.name,
        kind: isSet ? "component-set" : "component",
        pageId: page.id,
        description: node.description?.trim() || null,
        size: sizeOf(isSet ? (node.defaultVariant ?? variantNodes[0] ?? node) : node),
        links: (node.documentationLinks ?? []).map((link) => link.uri).slice(0, 20),
        previewFile,
        properties,
        variants: variantNodes.slice(0, 2_000).map((variant) => ({
          id: variant.id,
          name: variant.name,
          propertyValues: parseVariantName(variant.name),
          size: sizeOf(variant),
        })),
        tokenIds: usage.tokenIds,
        instanceOfIds: usage.instanceOfIds.filter((id) => id !== node.id),
      });
    }
  }

  if (previewsSkipped > 0) {
    report.warn(
      "previews-skipped",
      "info",
      `${previewsSkipped} component${previewsSkipped === 1 ? " has" : "s have"} no preview image (limit, size or export failure).`,
    );
  }
  if (!input.options.includePreviews) {
    report.unsupported(
      null,
      "component previews",
      "Preview images were switched off for this export.",
    );
  }

  // Gaps that apply to every export, stated once so nobody assumes otherwise.
  report.unsupported(
    null,
    "auto layout, padding and spacing values",
    "Component layout settings are not extracted by this version of the plugin; only overall width and height are.",
  );
  report.unsupported(
    null,
    "icon and image assets",
    "Only component preview images are exported; icons and other images are not packaged.",
  );
  report.unsupported(null, "layout grid and grid styles", "Grid styles are not extracted.");
  report.unsupported(
    null,
    "variable use inside components",
    "Only variables and styles applied directly to layers are found; values inherited from nested instances are attributed to those instances.",
  );
  if (components.length === 0) {
    report.warn(
      "no-components",
      "warning",
      "No components were found on the included pages. Components must be published as main components in this file.",
    );
  }

  return {
    format: PACKAGE_FORMAT,
    schemaVersion: PACKAGE_VERSION,
    extractedAt: input.now(),
    generator: { name: "DocuMode Figma plugin", version: PLUGIN_VERSION },
    source: {
      fileKey: input.file.fileKey,
      documodeFileId: input.file.documodeFileId,
      fileName: input.file.name,
      editorType: input.file.editorType,
      scope: included.length === input.pages.length ? "file" : "pages",
    },
    pages: input.pages.map((page) => ({ id: page.id, name: page.name, included: page.included })),
    components,
    tokens,
    files,
    unsupported: report.gaps,
    warnings: report.warnings,
  };
}
