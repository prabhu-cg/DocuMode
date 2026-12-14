import { CANONICAL_SCHEMA_VERSION, type DesignSystemDocument } from "@/modules/canonical";

const provenance = (externalId: string) => ({ externalId });
const unsupported = { status: "unsupported" } as const;
const available = <T>(value: T) => ({ status: "available", value }) as const;

export function fixtureDocument(): DesignSystemDocument {
  return {
    schemaVersion: CANONICAL_SCHEMA_VERSION,
    metadata: {
      name: "Fixture",
      description: { status: "unavailable" },
      sourceVersion: unsupported,
      lastModifiedAt: unsupported,
    },
    source: {
      adapterId: "fixture",
      adapterVersion: "1",
      externalId: "file-1",
      capturedAt: "2026-12-07T00:00:00Z",
    },
    pages: [{ id: "p1", name: "Actions", provenance: provenance("p1"), parentId: null, order: 0 }],
    components: [
      {
        id: "c1",
        name: "Button",
        provenance: provenance("c1"),
        kind: "component-set",
        pageId: "p1",
        description: unsupported,
        size: available({ width: 120, height: 40 }),
        previewAssetId: null,
        links: unsupported,
        properties: available([
          {
            id: "prop1",
            name: "Size",
            provenance: provenance("prop1"),
            type: "variant",
            defaultValue: available("md"),
            options: available(["sm", "md"]),
          },
        ]),
        variants: available([
          {
            id: "v1",
            name: "sm",
            provenance: provenance("v1"),
            propertyValues: { prop1: "sm" },
            size: unsupported,
          },
        ]),
      },
    ],
    tokens: [
      {
        id: "t1",
        name: "amber",
        provenance: provenance("t1"),
        type: "color",
        groupPath: ["colour"],
        description: unsupported,
        codeSyntax: unsupported,
        values: [
          {
            mode: "light",
            value: {
              kind: "literal",
              value: { colorSpace: "srgb", r: 0.9, g: 0.7, b: 0.1, alpha: 1 },
            },
          },
        ],
      },
      {
        id: "t2",
        name: "primary",
        provenance: provenance("t2"),
        type: "color",
        groupPath: [],
        description: unsupported,
        codeSyntax: unsupported,
        values: [{ mode: "light", value: { kind: "alias", tokenId: "t1" } }],
      },
    ],
    assets: [],
    relationships: [{ type: "uses-token", fromId: "c1", toId: "t2" }],
    warnings: [{ code: "effects-skipped", severity: "info", message: "Effects are not supported" }],
  };
}
