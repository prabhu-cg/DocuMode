import type {
  DesignComponent,
  DesignData,
  DesignToken,
  TokenValueView,
} from "@/modules/design-systems";
import { toComponentRows, toRelationshipRows, toTokenRows } from "@/modules/imports";
import { normalisePackage } from "@/modules/integrations";
import { stableUuid } from "./ids";
import { samplePackage } from "./sample-package";

export const EXAMPLE_NAME = "Sample design system";
export const EXAMPLE_DESCRIPTION =
  "A small, invented design system for learning DocuMode. It is read-only, and nothing in it describes a real product.";

/** Components that have a preview image in public/example/previews. */
const PREVIEWS = new Set(["avatar", "badge", "button", "card", "input", "toggle", "tooltip"]);
const assetIdOf = (key: string) => stableUuid(`asset:${key}`);

const previewKeyByAsset = new Map([...PREVIEWS].map((key) => [assetIdOf(key), key]));
export const examplePreviewUrl = (assetId: string) =>
  `/example/previews/${previewKeyByAsset.get(assetId) ?? "missing"}.png`;

let cached: DesignData | undefined;

/**
 * The sample's components and tokens, read the way a real import is: the sample Figma export is
 * checked and normalised by the same adapter, then turned into rows by the same mapping, and only
 * then given identifiers. So the example shows what the product really produces from a file.
 */
export function exampleDesignData(): DesignData {
  if (cached) return cached;
  const pkg = samplePackage();
  const doc = normalisePackage(pkg);
  const sourceId = stableUuid("source");

  const tokenRows = toTokenRows(doc);
  const tokenId = (external: string) => stableUuid(`token:${external}`);
  const nameOf = new Map(
    tokenRows.map((t) => [t.external_id, [...t.group_path, t.name].join(" / ")]),
  );

  const tokens: DesignToken[] = tokenRows.map((row) => ({
    id: tokenId(row.external_id),
    sourceId,
    externalId: row.external_id,
    name: row.name,
    groupPath: row.group_path,
    type: row.type,
    description: row.description,
    codeSyntax: row.code_syntax,
    values: (
      row.values as { mode: string; value: { kind: string; value?: unknown; tokenId?: string } }[]
    ).map((entry): TokenValueView =>
      entry.value.kind === "alias"
        ? {
            mode: entry.mode,
            kind: "alias",
            tokenId: tokenId(entry.value.tokenId ?? ""),
            name: nameOf.get(entry.value.tokenId ?? "") ?? "unknown token",
          }
        : { mode: entry.mode, kind: "literal", value: entry.value.value },
    ),
  }));

  const relationships = toRelationshipRows(doc);
  const componentId = (external: string) => stableUuid(`component:${external}`);
  const related = (type: string, from: string, make: (to: string) => string) =>
    relationships
      .filter((r) => r.type === type && r.from_external_id === from)
      .map((r) => make(r.to_external_id));

  const rows = toComponentRows(doc);
  const components: DesignComponent[] = rows.map((row) => {
    const key = row.name.toLowerCase();
    return {
      id: componentId(row.external_id),
      sourceId,
      externalId: row.external_id,
      name: row.name,
      kind: row.kind === "component-set" ? "component-set" : "component",
      description: row.description,
      pagePath: row.page_path,
      size: row.size,
      links: row.links ?? [],
      previewAssetId: PREVIEWS.has(key) ? assetIdOf(key) : null,
      removed: false,
      properties: row.properties.map((p) => ({
        externalId: p.external_id,
        name: p.name,
        type: p.type,
        defaultValue: p.default_value,
        options: Array.isArray(p.options) ? (p.options as string[]) : null,
      })),
      variants: row.variants.map((v) => ({
        externalId: v.external_id,
        name: v.name,
        propertyValues: v.property_values,
        size: v.size,
      })),
      tokenIds: related("uses-token", row.external_id, tokenId),
      instanceOf: related("instance-of", row.external_id, componentId),
    };
  });

  cached = {
    designSystem: {
      id: stableUuid("design-system"),
      name: EXAMPLE_NAME,
      description: EXAMPLE_DESCRIPTION,
      template: "minimal",
    },
    sources: [{ id: sourceId, name: EXAMPLE_NAME, capturedAt: pkg.extractedAt }],
    components,
    tokens,
    assets: components.flatMap((c) =>
      c.previewAssetId
        ? [
            {
              id: c.previewAssetId,
              externalId: c.name.toLowerCase(),
              name: `${c.name} preview`,
              mediaType: "image/png",
              sourceId,
            },
          ]
        : [],
    ),
  };
  return cached;
}
