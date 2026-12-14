/// <reference types="@figma/plugin-typings" />
/**
 * Runs in Figma's plugin sandbox. A thin bridge: it reads the open file through the Plugin API
 * and hands plain objects to `extract.ts`, which does the real work. It never writes to the
 * design (the single exception is a private id stored on the file so a later export can be
 * recognised as the same file) and has no network access.
 */
import {
  buildPackage,
  type ComponentNodeLike,
  type StyleInput,
  type VariableInput,
} from "./extract";

figma.showUI(__html__, { width: 440, height: 600, themeColors: true });

interface ExtractMessage {
  type: "extract";
  pageIds: string[];
  includePreviews: boolean;
}

const FILE_ID_KEY = "documodeFileId";

function randomId(): string {
  let id = "";
  for (let i = 0; i < 24; i++) id += Math.floor(Math.random() * 16).toString(16);
  return `dm-${id}`;
}

/** An id stored in the file itself, so renaming the file does not make it look new. */
function fileIdentity(): string | null {
  try {
    const existing = figma.root.getPluginData(FILE_ID_KEY);
    if (existing) return existing;
    const created = randomId();
    figma.root.setPluginData(FILE_ID_KEY, created);
    return created;
  } catch {
    return null; // View-only access cannot write it; the export says so.
  }
}

function sendInit(): void {
  figma.ui.postMessage({
    type: "init",
    fileName: figma.root.name,
    editorType: figma.editorType,
    pages: figma.root.children.map((page) => ({ id: page.id, name: page.name })),
  });
}

async function extract(message: ExtractMessage): Promise<void> {
  const progress = (text: string) => figma.ui.postMessage({ type: "progress", message: text });
  const chosen = new Set(message.pageIds);

  const pages = [];
  for (const page of figma.root.children) {
    const included = chosen.has(page.id);
    let components: ComponentNodeLike[] = [];
    if (included) {
      progress(`Loading page “${page.name}”…`);
      await page.loadAsync();
      components = page.findAllWithCriteria({
        types: ["COMPONENT", "COMPONENT_SET"],
      }) as unknown as ComponentNodeLike[];
    }
    pages.push({ id: page.id, name: page.name, included, components });
  }

  progress("Reading variables and styles…");
  const [collections, variables, paintStyles, textStyles, effectStyles] = await Promise.all([
    figma.variables.getLocalVariableCollectionsAsync(),
    figma.variables.getLocalVariablesAsync(),
    figma.getLocalPaintStylesAsync(),
    figma.getLocalTextStylesAsync(),
    figma.getLocalEffectStylesAsync(),
  ]);

  const documodeFileId = fileIdentity();
  const result = await buildPackage({
    file: {
      name: figma.root.name,
      fileKey: figma.fileKey ?? null,
      documodeFileId,
      editorType: figma.editorType,
    },
    pages,
    collections,
    variables: variables as unknown as VariableInput[],
    paintStyles: paintStyles as unknown as StyleInput[],
    textStyles: textStyles as unknown as StyleInput[],
    effectStyles: effectStyles as unknown as StyleInput[],
    options: { includePreviews: message.includePreviews, previewMaxSide: 480, previewLimit: 150 },
    exportPng: (node, maxSide) => {
      const longest = Math.max(node.width, node.height, 1);
      const scale = Math.min(2, Math.max(0.05, maxSide / longest));
      return (node as unknown as ExportMixin).exportAsync({
        format: "PNG",
        constraint: { type: "SCALE", value: scale },
      });
    },
    base64: (bytes) => figma.base64Encode(bytes),
    now: () => new Date().toISOString(),
    progress,
  });

  if (documodeFileId === null) {
    result.warnings.push({
      code: "file-id-not-stored",
      severity: "warning",
      message:
        "This file is view-only, so the plugin could not store an id in it. A later export is recognised by the file name; renaming the file would make it look new.",
    });
  }

  figma.ui.postMessage({
    type: "result",
    json: JSON.stringify(result),
    summary: {
      components: result.components.length,
      tokens: result.tokens.length,
      previews: Object.keys(result.files).length,
      warnings: result.warnings,
      unsupported: result.unsupported,
    },
  });
}

figma.ui.onmessage = (message: ExtractMessage | { type: "close" }) => {
  if (message.type === "close") {
    figma.closePlugin();
    return;
  }
  extract(message).catch((error: unknown) => {
    figma.ui.postMessage({
      type: "error",
      message: error instanceof Error ? error.message : "The export failed.",
    });
  });
};

sendInit();
