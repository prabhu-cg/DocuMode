// A small, made-up design system: the sample on the marketing page and the read-only example in the
// app. It is a valid DocuMode Figma export package, the same file the plugin would write, and its
// type is the real schema's, so the compiler rejects it if the format changes. Nothing here claims
// to be a real customer's system.
//
// Erasable TypeScript only (no enums, no path aliases at runtime), so Node can import it directly
// from the capture scripts.
import type { FigmaExportPackage, PackageComponent, PackageToken } from "@/modules/integrations";

const fromHex = (n: number, a = 1) => {
  // Sample colours are written as numbers (0xRRGGBB): they are data, not styling.
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a };
};
const colour = (
  id: number,
  name: string,
  light: number,
  dark: number,
  description: string | null = null,
  web: string | null = null,
): PackageToken => ({
  id: `VariableID:2:${id}`,
  // As the plugin writes it: the folders in the name are the group, the last part is the name.
  name: name.split("/").at(-1)!,
  origin: "variable",
  groupPath: ["Colour", ...name.split("/").slice(0, -1)],
  description,
  scopes: ["ALL_FILLS"],
  codeSyntax: web ? { WEB: web } : null,
  values: [
    { mode: "Light", value: { kind: "color", color: fromHex(light) } },
    { mode: "Dark", value: { kind: "color", color: fromHex(dark) } },
  ],
});
const space = (id: number, name: string, value: number): PackageToken => ({
  id: `VariableID:3:${id}`,
  name,
  origin: "variable",
  groupPath: ["Spacing"],
  description: null,
  scopes: ["GAP"],
  codeSyntax: { WEB: `var(--space-${name})` },
  values: [{ mode: "Value", value: { kind: "float", value } }],
});
const radius = (id: number, name: string, value: number): PackageToken => ({
  id: `VariableID:4:${id}`,
  name,
  origin: "variable",
  groupPath: ["Radius"],
  description: null,
  scopes: ["CORNER_RADIUS"],
  codeSyntax: { WEB: `var(--radius-${name})` },
  values: [{ mode: "Value", value: { kind: "float", value } }],
});
const text = (
  id: string,
  name: string,
  family: string,
  style: string,
  size: number,
  line: number,
): PackageToken => ({
  id: `S:text-${id}`,
  name,
  origin: "text-style",
  groupPath: ["Type"],
  description: null,
  scopes: null,
  codeSyntax: null,
  values: [
    {
      mode: "default",
      value: {
        kind: "typography",
        fontFamily: family,
        fontStyle: style,
        fontSize: size,
        lineHeight: { unit: "PIXELS", value: line },
        letterSpacing: { unit: "PERCENT", value: 0 },
      },
    },
  ],
});

type Size = "sm" | "md" | "lg";
const variantNames = (kinds: string[], sizes: Size[]) =>
  kinds.flatMap((kind) => sizes.map((size) => ({ kind, size })));
const widths: Record<Size, number> = { sm: 96, md: 120, lg: 144 };
const heights: Record<Size, number> = { sm: 32, md: 40, lg: 48 };

/** `again: true` is the same file after the designer has changed it a little. */
export function samplePackage({
  previews = {},
  again = false,
}: {
  /** Preview images by name (base64 PNG). Without them, components simply have no preview. */
  previews?: Record<string, string>;
  again?: boolean;
} = {}): FigmaExportPackage {
  const kinds = again
    ? ["Primary", "Outline", "Ghost", "Destructive"]
    : ["Primary", "Outline", "Ghost"];
  const button: PackageComponent = {
    id: "1:10",
    name: "Button",
    kind: "component-set",
    pageId: "0:2",
    description: null, // the file has none: the story shows what that looks like, then a person writes one
    size: { width: 120, height: 40 },
    links: [],
    previewFile: "preview-button",
    properties: [
      { id: "Variant", name: "Variant", type: "VARIANT", defaultValue: "Primary", options: kinds },
      {
        id: "Size",
        name: "Size",
        type: "VARIANT",
        defaultValue: "md",
        options: ["sm", "md", "lg"],
      },
      {
        id: "State",
        name: "State",
        type: "VARIANT",
        defaultValue: "default",
        options: ["default", "hover", "disabled"],
      },
      { id: "Icon#1:2", name: "Icon", type: "BOOLEAN", defaultValue: false, options: null },
      { id: "Label#1:3", name: "Label", type: "TEXT", defaultValue: "Button", options: null },
    ],
    variants: variantNames(kinds, ["sm", "md", "lg"]).map(({ kind, size }, i) => ({
      id: `1:${100 + i}`,
      name: `Variant=${kind}, Size=${size}, State=default`,
      propertyValues: { Variant: kind, Size: size, State: "default" },
      size: { width: widths[size], height: heights[size] },
    })),
    tokenIds: ["VariableID:2:1", "VariableID:2:3", "VariableID:4:1", "S:text-label"],
    instanceOfIds: [],
  };
  const components: PackageComponent[] = [
    button,
    {
      id: "1:20",
      name: "Input",
      kind: "component-set",
      pageId: "0:2",
      description: "A single-line text field with a label.",
      size: { width: 280, height: 64 },
      links: [],
      previewFile: "preview-input",
      properties: [
        {
          id: "State",
          name: "State",
          type: "VARIANT",
          defaultValue: "default",
          options: ["default", "focus", "error"],
        },
        {
          id: "Label#1:21",
          name: "Label",
          type: "TEXT",
          defaultValue: "Email address",
          options: null,
        },
      ],
      variants: ["default", "focus", "error"].map((state, i) => ({
        id: `1:${200 + i}`,
        name: `State=${state}`,
        propertyValues: { State: state },
        size: { width: 280, height: 64 },
      })),
      tokenIds: ["VariableID:2:2", "VariableID:2:4", "VariableID:4:1"],
      instanceOfIds: [],
    },
    {
      id: "1:30",
      name: "Badge",
      kind: "component",
      pageId: "0:2",
      description: null,
      size: { width: 52, height: 24 },
      links: [],
      previewFile: "preview-badge",
      properties: [
        { id: "Label#1:31", name: "Label", type: "TEXT", defaultValue: "New", options: null },
      ],
      variants: [],
      tokenIds: ["VariableID:2:5", "S:text-label"],
      instanceOfIds: [],
    },
    {
      id: "1:40",
      name: "Card",
      kind: "component",
      pageId: "0:3",
      description: "A container for one idea and the action that follows from it.",
      size: { width: 320, height: 176 },
      links: [],
      previewFile: "preview-card",
      properties: [
        {
          id: "Title#1:41",
          name: "Title",
          type: "TEXT",
          defaultValue: "Card title",
          options: null,
        },
      ],
      variants: [],
      tokenIds: ["VariableID:2:2", "VariableID:2:4", "VariableID:4:2", "VariableID:3:3"],
      instanceOfIds: ["1:10", "1:30"],
    },
    {
      id: "1:50",
      name: "Avatar",
      kind: "component-set",
      pageId: "0:3",
      description: null,
      size: { width: 40, height: 40 },
      links: [],
      previewFile: "preview-avatar",
      properties: [
        {
          id: "Size",
          name: "Size",
          type: "VARIANT",
          defaultValue: "md",
          options: ["sm", "md", "lg"],
        },
      ],
      variants: ["sm", "md", "lg"].map((size, i) => ({
        id: `1:${500 + i}`,
        name: `Size=${size}`,
        propertyValues: { Size: size },
        size: {
          width: { sm: 32, md: 40, lg: 56 }[size as Size],
          height: { sm: 32, md: 40, lg: 56 }[size as Size],
        },
      })),
      tokenIds: ["VariableID:2:5"],
      instanceOfIds: [],
    },
  ];
  if (again) {
    components.push({
      id: "1:70",
      name: "Tooltip",
      kind: "component",
      pageId: "0:3",
      description: "A short label that appears on hover or focus.",
      size: { width: 96, height: 32 },
      links: [],
      previewFile: "preview-tooltip",
      properties: [
        { id: "Label#1:71", name: "Label", type: "TEXT", defaultValue: "Tooltip", options: null },
      ],
      variants: [],
      tokenIds: ["VariableID:2:3"],
      instanceOfIds: [],
    });
  } else {
    components.push({
      id: "1:60",
      name: "Toggle",
      kind: "component",
      pageId: "0:3",
      description: "A switch for an on or off setting.",
      size: { width: 44, height: 24 },
      links: [],
      previewFile: "preview-toggle",
      properties: [
        { id: "On#1:61", name: "On", type: "BOOLEAN", defaultValue: false, options: null },
      ],
      variants: [],
      tokenIds: ["VariableID:2:1"],
      instanceOfIds: [],
    });
  }

  const files: FigmaExportPackage["files"] = {};
  for (const [name, data] of Object.entries(previews)) {
    files[`preview-${name}`] = { mediaType: "image/png", encoding: "base64", data };
  }
  if (again) delete files["preview-toggle"];
  else delete files["preview-tooltip"];

  return {
    format: "documode.figma-export",
    schemaVersion: "1.0.0",
    extractedAt: again ? "2026-12-15T10:30:00.000Z" : "2026-12-14T16:00:00.000Z",
    generator: { name: "DocuMode Figma plugin", version: "1.0.0" },
    source: {
      fileKey: null,
      documodeFileId: "dm-sample-design-system",
      fileName: "Sample design system",
      editorType: "figma",
      scope: "file",
    },
    pages: [
      { id: "0:1", name: "Foundations", included: true },
      { id: "0:2", name: "Actions and forms", included: true },
      { id: "0:3", name: "Content", included: true },
    ],
    components,
    tokens: [
      colour(
        1,
        "brand/primary",
        0xe8b923,
        0xe8b923,
        "The one filled action colour.",
        "var(--color-primary)",
      ),
      colour(2, "surface/default", 0xffffff, 0x1c1b19, null, "var(--color-surface)"),
      colour(3, "text/primary", 0x353335, 0xfaf8f2, null, "var(--color-text)"),
      colour(4, "border/default", 0x8a7f6e, 0x7d7569, null, "var(--color-border)"),
      colour(5, "brand/soft", 0xfaf4df, 0x2a2410, null, "var(--color-soft)"),
      colour(6, "status/success", 0x146c43, 0x7ee2ab, null, "var(--color-success)"),
      colour(7, "status/danger", 0xb3261e, 0xff9d95, null, "var(--color-danger)"),
      space(1, "4", 4),
      space(2, "8", 8),
      space(3, "16", 16),
      space(4, "24", 24),
      radius(1, "input", 8),
      radius(2, "card", again ? 24 : 20),
      text("display", "Display", "Newsreader", "Medium", 48, 52),
      text("heading", "Heading", "Newsreader", "Medium", 28, 35),
      text("body", "Body", "DM Sans", "Regular", 16, 24),
      text("label", "Label", "DM Sans", "SemiBold", 12, 16),
      {
        id: "S:shadow-raised",
        name: "Raised",
        origin: "effect-style",
        groupPath: ["Shadow"],
        description: null,
        scopes: null,
        codeSyntax: null,
        values: [
          {
            mode: "default",
            value: {
              kind: "effects",
              effects: [
                {
                  type: "DROP_SHADOW",
                  color: fromHex(0x1b1a1a, 0.14),
                  offsetX: 0,
                  offsetY: 8,
                  radius: 24,
                  spread: -6,
                },
              ],
            },
          },
        ],
      },
    ],
    files,
    unsupported: [
      {
        entityId: null,
        property: "gradient fills",
        reason: "Gradient paint styles are not exported.",
      },
    ],
    warnings: [],
  };
}
