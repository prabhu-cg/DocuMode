import type { SnapshotToken } from "./snapshot";

/** Plain-text renderings of token values. Used by the site, Markdown and the editor alike. */
const hex = (n: number) =>
  Math.round(Math.min(1, Math.max(0, n)) * 255)
    .toString(16)
    .padStart(2, "0");

export function colorHex(c: { r: number; g: number; b: number; alpha: number }): string {
  const base = `#${hex(c.r)}${hex(c.g)}${hex(c.b)}`.toUpperCase();
  return c.alpha < 1 ? `${base}${hex(c.alpha).toUpperCase()}` : base;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const dim = (v: unknown): string | null =>
  isObject(v) && typeof v.value === "number" && typeof v.unit === "string"
    ? `${Math.round(v.value * 100) / 100}${v.unit === "percent" ? "%" : v.unit}`
    : null;
const fieldValue = (f: unknown): unknown =>
  isObject(f) && f.status === "available" ? f.value : undefined;

export function isColor(v: unknown): v is { r: number; g: number; b: number; alpha: number } {
  return (
    isObject(v) &&
    typeof v.r === "number" &&
    typeof v.g === "number" &&
    typeof v.b === "number" &&
    typeof v.alpha === "number"
  );
}

export function formatLiteral(type: string, value: unknown): string {
  if (type === "color" && isColor(value)) return colorHex(value);
  if ((type === "spacing" || type === "dimension") && dim(value)) return dim(value)!;
  if (type === "typography" && isObject(value)) {
    const family = fieldValue(value.fontFamily);
    const weight = fieldValue(value.fontWeight);
    const sizeText = dim(fieldValue(value.fontSize));
    const line = fieldValue(value.lineHeight);
    const lineText = typeof line === "number" ? `${line}` : dim(line);
    const spacing = dim(fieldValue(value.letterSpacing));
    return [
      [family, weight].filter(Boolean).join(" "),
      sizeText,
      lineText ? `line height ${lineText}` : "line height auto",
      spacing ? `letter spacing ${spacing}` : null,
    ]
      .filter(Boolean)
      .join(", ");
  }
  if (type === "effect" && Array.isArray(value)) {
    return value
      .map((effect) => {
        if (!isObject(effect)) return "effect";
        if (effect.kind === "drop-shadow" || effect.kind === "inner-shadow") {
          const c = isColor(effect.color) ? colorHex(effect.color) : "";
          return `${String(effect.kind).replace("-", " ")} ${dim(effect.offsetX)} ${dim(effect.offsetY)} blur ${dim(effect.blur)} ${c}`.trim();
        }
        return `${String(effect.kind).replace("-", " ")} ${dim(effect.radius)}`;
      })
      .join("; ");
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean")
    return String(value);
  return JSON.stringify(value);
}

export function formatTokenValue(
  token: SnapshotToken,
  entry: SnapshotToken["values"][number],
): string {
  return entry.kind === "alias" ? `→ ${entry.name}` : formatLiteral(token.type, entry.value);
}

export const tokenPath = (token: { groupPath: string[]; name: string }) =>
  [...token.groupPath, token.name].join(" / ");

export const TOKEN_TYPE_LABELS: Record<string, string> = {
  color: "Colour",
  typography: "Typography",
  spacing: "Spacing",
  dimension: "Dimension",
  effect: "Effect",
  number: "Number",
  string: "Text",
  boolean: "Boolean",
  unsupported: "Not supported",
};

/** The tokens a token-reference block points at, in a stable order. */
export function resolveTokens(
  tokens: Record<string, SnapshotToken>,
  reference:
    { mode: "all" } | { mode: "type"; tokenType: string } | { mode: "ids"; tokenIds: string[] },
): SnapshotToken[] {
  const all = Object.values(tokens);
  const picked =
    reference.mode === "all"
      ? all
      : reference.mode === "type"
        ? all.filter((t) => t.type === reference.tokenType)
        : reference.tokenIds.flatMap((id) => (tokens[id] ? [tokens[id]] : []));
  return picked.sort((a, b) => tokenPath(a).localeCompare(tokenPath(b)));
}
