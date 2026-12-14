import { z } from "zod";
import { AppError } from "@/lib/errors";
import type { SourceAdapter } from "../../adapter";
import { FIGMA_ADAPTER_ID, FIGMA_ADAPTER_VERSION, normalisePackage } from "./normalise";
import { FigmaExportPackage } from "./package";

export * from "./normalise";
export * from "./package";

/** Parses package bytes, describing what is wrong in terms a person can act on. */
export function parseFigmaPackage(bytes: Uint8Array): FigmaExportPackage {
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new AppError(
      "validation_failed",
      "This file is not valid JSON. Export it again from the DocuMode Figma plugin.",
    );
  }
  if (
    typeof json === "object" &&
    json !== null &&
    (json as { format?: unknown }).format !== "documode.figma-export"
  ) {
    throw new AppError(
      "validation_failed",
      "This is not a DocuMode Figma export. Use the DocuMode plugin’s “Download export” button.",
    );
  }
  const result = FigmaExportPackage.safeParse(json);
  if (!result.success) throw packageProblem(result.error);
  return result.data;
}

/** Field paths only, never the values: a package can hold anything. */
function packageProblem(error: z.ZodError): AppError {
  const seen = new Set<string>();
  for (const issue of error.issues) {
    const path = issue.path.map(String).join(".") || "(root)";
    seen.add(`${path}: ${issue.message}`);
    if (seen.size >= 8) break;
  }
  const first = error.issues.find((i) => i.path[0] === "schemaVersion");
  return new AppError(
    "validation_failed",
    first
      ? "This export was made by a different version of the plugin. Update the plugin and export again."
      : `The export does not match the expected format. ${[...seen].join("; ")}`,
    { cause: error },
  );
}

/** Import by file: the plugin runs inside Figma, so there is nothing to capture here. */
export const figmaPluginAdapter: SourceAdapter<{ sourceKey: string; fileName: string }> = {
  id: FIGMA_ADAPTER_ID,
  displayName: "Figma (plugin export)",
  version: FIGMA_ADAPTER_VERSION,
  capabilities: {
    pages: "full",
    components: "full",
    variants: "full",
    properties: "full",
    tokens: "partial",
    typography: "full",
    effects: "full",
    assets: "partial",
  },
  configSchema: z.strictObject({
    sourceKey: z.string().min(1).max(200),
    fileName: z.string().max(500),
  }),
  capture() {
    throw new AppError(
      "validation_failed",
      "This source is imported from a file exported by the plugin.",
    );
  },
  async normalise(snapshot) {
    return normalisePackage(parseFigmaPackage(snapshot.bytes));
  },
};
