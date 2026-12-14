import { describe, expect, it } from "vitest";
import { DesignSystemDocument } from "@/modules/canonical";
import { FigmaExportPackage, normalisePackage } from "@/modules/integrations";
import {
  buildPackage,
  collectAliasIds,
  collectUsage,
  type ComponentNodeLike,
  type ExtractInput,
} from "../../figma-plugin/src/extract";
import { PNG_1X1 } from "../support/figma-package";

const png = new Uint8Array(Buffer.from(PNG_1X1, "base64"));

function variant(id: string, name: string, width: number): ComponentNodeLike {
  return {
    id,
    name,
    type: "COMPONENT",
    width,
    height: 40,
    parent: { id: "1:10", type: "COMPONENT_SET" },
  };
}

/** Figma-shaped nodes: the property names are the ones the Plugin API uses. */
function input(overrides: Partial<ExtractInput> = {}): ExtractInput {
  const sm = variant("1:11", "Size=sm, State=default", 96);
  const md = variant("1:12", "Size=md, State=default", 120);
  const set: ComponentNodeLike = {
    id: "1:10",
    name: "Button",
    type: "COMPONENT_SET",
    description: "  Triggers an action.  ",
    documentationLinks: [{ uri: "https://example.com/button" }],
    width: 400,
    height: 300,
    children: [sm, md],
    defaultVariant: md,
    componentPropertyDefinitions: {
      Size: { type: "VARIANT", defaultValue: "md", variantOptions: ["sm", "md"] },
      State: { type: "VARIANT", defaultValue: "default", variantOptions: ["default", "hover"] },
      "Disabled#1:2": { type: "BOOLEAN", defaultValue: false },
    },
  };
  // Layers live inside the variants; the set itself has them as children.
  sm.children = [
    {
      id: "2:1",
      name: "Label",
      type: "TEXT",
      textStyleId: "S:text-body",
      fills: [
        {
          type: "SOLID",
          boundVariables: { color: { type: "VARIABLE_ALIAS", id: "VariableID:1:1" } },
        },
      ],
    },
    {
      id: "2:2",
      name: "Icon",
      type: "INSTANCE",
      getMainComponentAsync: async () => ({
        id: "1:21",
        parent: { id: "1:20", type: "COMPONENT_SET" },
      }),
    },
  ];
  return {
    file: { name: "Acme", fileKey: null, documodeFileId: "dm-1", editorType: "figma" },
    pages: [
      { id: "0:1", name: "Actions", included: true, components: [set, sm, md] },
      { id: "0:2", name: "Scratch", included: false, components: [] },
    ],
    collections: [
      {
        id: "C:1",
        name: "Colour",
        modes: [
          { modeId: "m1", name: "Light" },
          { modeId: "m2", name: "Dark" },
        ],
      },
    ],
    variables: [
      {
        id: "VariableID:1:1",
        name: "brand/primary",
        resolvedType: "COLOR",
        scopes: ["ALL_FILLS"],
        codeSyntax: { WEB: "var(--brand-primary)" },
        variableCollectionId: "C:1",
        valuesByMode: {
          m1: { r: 0.9, g: 0.7, b: 0.1, a: 1 },
          m2: { r: 0.5, g: 0.5, b: 0.5 },
        },
      },
      {
        id: "VariableID:1:2",
        name: "action",
        resolvedType: "COLOR",
        variableCollectionId: "C:1",
        valuesByMode: {
          m1: { type: "VARIABLE_ALIAS", id: "VariableID:1:1" },
          m2: { type: "VARIABLE_ALIAS", id: "VariableID:1:1" },
        },
      },
    ],
    paintStyles: [
      {
        id: "S:solid",
        name: "Brand/Yellow",
        paints: [{ type: "SOLID", color: { r: 1, g: 1, b: 0 }, opacity: 0.5 }],
      },
      { id: "S:gradient", name: "Sky", paints: [{ type: "GRADIENT_LINEAR" }] },
    ],
    textStyles: [
      {
        id: "S:text-body",
        name: "Body/Regular",
        fontName: { family: "Inter", style: "Regular" },
        fontSize: 16,
        lineHeight: { unit: "AUTO" },
        letterSpacing: { unit: "PERCENT", value: 0 },
      },
    ],
    effectStyles: [
      {
        id: "S:shadow",
        name: "Shadow/1",
        effects: [
          {
            type: "DROP_SHADOW",
            visible: true,
            color: { r: 0, g: 0, b: 0, a: 0.2 },
            offset: { x: 0, y: 2 },
            radius: 4,
            spread: 1,
          },
          { type: "NOISE", visible: true },
        ],
      },
    ],
    options: { includePreviews: true, previewMaxSide: 480, previewLimit: 10 },
    exportPng: async () => png,
    base64: (bytes) => Buffer.from(bytes).toString("base64"),
    now: () => "2026-12-14T10:00:00.000Z",
    ...overrides,
  };
}

describe("Figma plugin extraction", () => {
  it("produces a package the app accepts and normalises", async () => {
    const pkg = await buildPackage(input());
    const parsed = FigmaExportPackage.safeParse(pkg);
    expect(parsed.error?.issues ?? []).toEqual([]);
    expect(
      DesignSystemDocument.safeParse(normalisePackage(parsed.data!)).error?.issues ?? [],
    ).toEqual([]);
  });

  it("lists a variant set once, with its variants and properties", async () => {
    const { components } = await buildPackage(input());
    expect(components).toHaveLength(1);
    const [button] = components;
    expect(button).toMatchObject({
      id: "1:10",
      kind: "component-set",
      description: "Triggers an action.",
    });
    expect(button!.variants.map((v) => v.propertyValues)).toEqual([
      { Size: "sm", State: "default" },
      { Size: "md", State: "default" },
    ]);
    expect(button!.properties.map((p) => [p.id, p.name, p.type])).toEqual([
      ["Size", "Size", "VARIANT"],
      ["State", "State", "VARIANT"],
      ["Disabled#1:2", "Disabled", "BOOLEAN"],
    ]);
  });

  it("takes the size and preview from the default variant, not the whole set", async () => {
    const seen: string[] = [];
    const { components } = await buildPackage(
      input({ exportPng: async (node) => (seen.push(node.id), png) }),
    );
    expect(components[0]!.size).toEqual({ width: 120, height: 40 });
    expect(seen).toEqual(["1:12"]);
  });

  it("finds variables, styles and nested components used in the layers", async () => {
    const { components } = await buildPackage(input());
    expect(components[0]!.tokenIds.sort()).toEqual(["S:text-body", "VariableID:1:1"]);
    expect(components[0]!.instanceOfIds).toEqual(["1:20"]);
  });

  it("names modes and keeps aliases", async () => {
    const { tokens } = await buildPackage(input());
    const brand = tokens.find((t) => t.id === "VariableID:1:1")!;
    expect(brand.groupPath).toEqual(["Colour", "brand"]);
    expect(brand.values.map((v) => v.mode)).toEqual(["Light", "Dark"]);
    expect(brand.codeSyntax).toEqual({ WEB: "var(--brand-primary)" });
    expect(tokens.find((t) => t.id === "VariableID:1:2")!.values[0]!.value).toEqual({
      kind: "alias",
      tokenId: "VariableID:1:1",
    });
  });

  it("exports what it can read of styles and says what it cannot", async () => {
    const pkg = await buildPackage(input());
    expect(pkg.tokens.map((t) => t.id)).toContain("S:solid");
    expect(pkg.tokens.map((t) => t.id)).not.toContain("S:gradient");
    const reasons = pkg.unsupported.map((u) => `${u.property}: ${u.reason}`).join("\n");
    expect(reasons).toMatch(/paint styles/);
    expect(reasons).toMatch(/NOISE/);
    expect(reasons).toMatch(/auto layout/);
    const shadow = pkg.tokens.find((t) => t.id === "S:shadow")!.values[0]!.value;
    expect(shadow).toMatchObject({
      kind: "effects",
      effects: [{ type: "DROP_SHADOW", spread: 1 }],
    });
  });

  it("reads only the pages it was told to", async () => {
    const pkg = await buildPackage(input());
    expect(pkg.pages.map((p) => [p.name, p.included])).toEqual([
      ["Actions", true],
      ["Scratch", false],
    ]);
    expect(pkg.source.scope).toBe("pages");
  });

  it("carries on when a preview fails, and reports it", async () => {
    const pkg = await buildPackage(
      input({
        exportPng: async () => {
          throw new Error("nope");
        },
      }),
    );
    expect(pkg.components[0]!.previewFile).toBeNull();
    expect(pkg.warnings.map((w) => w.code)).toContain("preview-failed");
  });

  it("leaves out an oversized preview", async () => {
    const pkg = await buildPackage(input({ exportPng: async () => new Uint8Array(2_000_000) }));
    expect(pkg.files).toEqual({});
    expect(pkg.warnings.map((w) => w.code)).toContain("preview-too-large");
  });

  it("does not export previews when switched off, and says so", async () => {
    const pkg = await buildPackage(
      input({ options: { includePreviews: false, previewMaxSide: 1, previewLimit: 0 } }),
    );
    expect(pkg.files).toEqual({});
    expect(pkg.unsupported.map((u) => u.property)).toContain("component previews");
  });

  it("warns when no components are found", async () => {
    const pkg = await buildPackage(
      input({ pages: [{ id: "0:1", name: "Empty", included: true, components: [] }] }),
    );
    expect(pkg.warnings.map((w) => w.code)).toContain("no-components");
  });

  it("skips values it cannot read rather than inventing them", async () => {
    const pkg = await buildPackage(
      input({
        variables: [
          {
            id: "V:x",
            name: "odd",
            resolvedType: "COLOR",
            variableCollectionId: "C:1",
            valuesByMode: { m1: "not a colour" },
          },
        ],
      }),
    );
    expect(pkg.tokens.find((t) => t.id === "V:x")).toBeUndefined();
    expect(pkg.unsupported.some((u) => u.entityId === "V:x")).toBe(true);
  });
});

describe("usage scanning", () => {
  it("finds aliases however deeply they are nested", () => {
    const found = new Set<string>();
    collectAliasIds(
      {
        fills: [{ type: "VARIABLE_ALIAS", id: "a" }],
        x: { y: { type: "VARIABLE_ALIAS", id: "b" } },
      },
      found,
    );
    expect([...found].sort()).toEqual(["a", "b"]);
  });

  it("stops on a huge tree instead of hanging", async () => {
    const leaf = (i: number) => ({ id: `n${i}`, name: "n", type: "FRAME" });
    const root = {
      id: "r",
      name: "r",
      type: "FRAME",
      children: Array.from({ length: 6_000 }, (_, i) => leaf(i)),
    };
    expect((await collectUsage(root)).truncated).toBe(true);
  });

  it("ignores a library component it cannot resolve", async () => {
    const root = {
      id: "r",
      name: "r",
      type: "INSTANCE",
      getMainComponentAsync: async () => {
        throw new Error("remote");
      },
    };
    expect((await collectUsage(root)).instanceOfIds).toEqual([]);
  });
});
