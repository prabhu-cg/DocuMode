import { slugify } from "@/lib/slug";
import type { ExportFormat } from "@/modules/billing";
import type { DocumentationSnapshot } from "@/modules/publishing";
import { exportJson } from "./json";
import { exportMarkdown } from "./markdown";

export * from "./json";
export * from "./markdown";

export interface ExportFile {
  body: string;
  filename: string;
  contentType: string;
}

export function renderExport(format: ExportFormat, snapshot: DocumentationSnapshot): ExportFile {
  const base = slugify(snapshot.designSystem.name, "documentation");
  return format === "markdown"
    ? {
        body: exportMarkdown(snapshot),
        filename: `${base}.md`,
        contentType: "text/markdown; charset=utf-8",
      }
    : {
        body: JSON.stringify(exportJson(snapshot), null, 2) + "\n",
        filename: `${base}.json`,
        contentType: "application/json; charset=utf-8",
      };
}
