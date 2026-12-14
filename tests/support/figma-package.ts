import type { FigmaExportPackage } from "@/modules/integrations";

/** A 1×1 transparent PNG. */
export const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

/** What the plugin would write for a small but realistic file. Tests may mutate the result. */
export function figmaPackage(): FigmaExportPackage {
  return {
    format: "documode.figma-export",
    schemaVersion: "1.0.0",
    extractedAt: "2026-12-14T09:00:00.000Z",
    generator: { name: "DocuMode Figma plugin", version: "1.0.0" },
    source: {
      fileKey: null,
      documodeFileId: "dm-file-1",
      fileName: "Acme design system",
      editorType: "figma",
      scope: "file",
    },
    pages: [
      { id: "0:1", name: "Foundations", included: true },
      { id: "0:2", name: "Actions", included: true },
      { id: "0:3", name: "Scratch", included: false },
    ],
    components: [
      {
        id: "1:10",
        name: "Button",
        kind: "component-set",
        pageId: "0:2",
        description: "Triggers an action.",
        size: { width: 120, height: 40 },
        links: ["https://example.com/button"],
        previewFile: "preview-1-10",
        properties: [
          { id: "Size", name: "Size", type: "VARIANT", defaultValue: "md", options: ["sm", "md"] },
          {
            id: "Disabled#1:2",
            name: "Disabled",
            type: "BOOLEAN",
            defaultValue: false,
            options: null,
          },
        ],
        variants: [
          {
            id: "1:11",
            name: "Size=sm",
            propertyValues: { Size: "sm" },
            size: { width: 96, height: 32 },
          },
          {
            id: "1:12",
            name: "Size=md",
            propertyValues: { Size: "md" },
            size: { width: 120, height: 40 },
          },
        ],
        tokenIds: ["VariableID:1:1", "S:text-body", "VariableID:from-a-library"],
        instanceOfIds: ["1:20"],
      },
      {
        id: "1:20",
        name: "Icon",
        kind: "component",
        pageId: "0:2",
        description: null,
        size: { width: 16, height: 16 },
        links: [],
        previewFile: null,
        properties: [],
        variants: [],
        tokenIds: [],
        instanceOfIds: [],
      },
    ],
    tokens: [
      {
        id: "VariableID:1:1",
        name: "color/brand",
        origin: "variable",
        groupPath: ["Colour"],
        description: "Primary brand colour.",
        scopes: ["ALL_FILLS"],
        codeSyntax: { WEB: "var(--color-brand)" },
        values: [
          { mode: "Light", value: { kind: "color", color: { r: 0.9, g: 0.7, b: 0.1, a: 1 } } },
          { mode: "Dark", value: { kind: "color", color: { r: 0.95, g: 0.8, b: 0.3, a: 1 } } },
        ],
      },
      {
        id: "VariableID:1:2",
        name: "color/action",
        origin: "variable",
        groupPath: ["Colour"],
        description: null,
        scopes: null,
        codeSyntax: null,
        values: [
          { mode: "Light", value: { kind: "alias", tokenId: "VariableID:1:1" } },
          { mode: "Dark", value: { kind: "alias", tokenId: "VariableID:1:1" } },
        ],
      },
      {
        id: "VariableID:1:3",
        name: "space/4",
        origin: "variable",
        groupPath: ["Spacing"],
        description: null,
        scopes: ["GAP"],
        codeSyntax: null,
        values: [{ mode: "Value", value: { kind: "float", value: 16 } }],
      },
      {
        id: "S:text-body",
        name: "Body",
        origin: "text-style",
        groupPath: [],
        description: null,
        scopes: null,
        codeSyntax: null,
        values: [
          {
            mode: "default",
            value: {
              kind: "typography",
              fontFamily: "Inter",
              fontStyle: "Regular",
              fontSize: 16,
              lineHeight: { unit: "AUTO" },
              letterSpacing: { unit: "PERCENT", value: 0 },
            },
          },
        ],
      },
      {
        id: "S:shadow-1",
        name: "Shadow/1",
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
                  color: { r: 0, g: 0, b: 0, a: 0.2 },
                  offsetX: 0,
                  offsetY: 2,
                  radius: 4,
                },
              ],
            },
          },
        ],
      },
    ],
    files: { "preview-1-10": { mediaType: "image/png", encoding: "base64", data: PNG_1X1 } },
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
