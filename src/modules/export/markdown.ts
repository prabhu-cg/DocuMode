import {
  formatTokenValue,
  resolveTokens,
  TOKEN_TYPE_LABELS,
  tokenPath,
  type DocumentationSnapshot,
  type SnapshotPage,
} from "@/modules/publishing";
import type { DocBlock } from "@/modules/editing";

/** Keeps authored text from becoming markup in whatever reads the file next. */
const text = (value: string) => value.replace(/</g, "\\<").replace(/\r\n?/g, "\n");
const cell = (value: unknown) =>
  text(String(value ?? ""))
    .replace(/\|/g, "\\|")
    .replace(/\n+/g, " ")
    .trim() || " ";
const size = (s: { width: number; height: number } | null) =>
  s ? `${Math.round(s.width * 100) / 100} × ${Math.round(s.height * 100) / 100} px` : "";

function fence(code: string): string {
  const longest = Math.max(2, ...(code.match(/`+/g) ?? []).map((run) => run.length));
  return "`".repeat(longest + 1);
}

function table(header: string[], rows: string[][]): string {
  return [
    `| ${header.map(cell).join(" | ")} |`,
    `| ${header.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  ].join("\n");
}

function renderBlock(block: DocBlock, snapshot: DocumentationSnapshot, pageLevel: number): string {
  switch (block.type) {
    case "heading":
      return `${"#".repeat(Math.min(6, pageLevel + block.content.level - 1))} ${text(block.content.text)}`;
    case "paragraph":
      return text(block.content.text);
    case "image":
      return `*[Image: ${text(block.content.alt || "untitled")}${block.content.caption ? ` — ${text(block.content.caption)}` : ""}. Images are not embedded in Markdown; the JSON export lists them.]*`;
    case "component-preview": {
      const component = snapshot.components[block.content.componentId];
      return `*[Preview image of ${text(component?.name ?? "a component")}. Images are not embedded in Markdown.]*`;
    }
    case "properties-table": {
      const component = snapshot.components[block.content.componentId];
      if (!component) return "*[This component is no longer available.]*";
      if (component.properties.length === 0) return "*This component has no properties.*";
      return table(
        ["Property", "Type", "Default", "Options"],
        component.properties.map((p) => [
          p.name,
          p.type,
          p.defaultValue === null ? "" : String(p.defaultValue),
          (p.options ?? []).join(", "),
        ]),
      );
    }
    case "code": {
      const f = fence(block.content.code);
      return `${f}${block.content.language.replace(/[^A-Za-z0-9+#._-]/g, "")}\n${block.content.code}\n${f}${block.content.caption ? `\n\n*${text(block.content.caption)}*` : ""}`;
    }
    case "token-reference": {
      const tokens = resolveTokens(snapshot.tokens, block.content);
      if (tokens.length === 0) return "*No tokens to show.*";
      return table(
        ["Token", "Type", "Value", "Code"],
        tokens.map((t) => [
          tokenPath(t),
          TOKEN_TYPE_LABELS[t.type] ?? t.type,
          t.values
            .map((v) =>
              t.values.length > 1 ? `${v.mode}: ${formatTokenValue(t, v)}` : formatTokenValue(t, v),
            )
            .join("; "),
          t.codeSyntax
            ? Object.entries(t.codeSyntax)
                .map(([k, v]) => `${k}: ${v}`)
                .join("; ")
            : "",
        ]),
      );
    }
    case "do-dont":
      return `**Do**\n\n> ${text(block.content.doText).replace(/\n/g, "\n> ")}\n\n**Don’t**\n\n> ${text(block.content.dontText).replace(/\n/g, "\n> ")}`;
    case "callout": {
      const label = {
        info: "Note",
        warning: "Warning",
        success: "Success",
        suggestion: "Suggestion",
      }[block.content.tone];
      return `> **${text(block.content.title ?? label)}**\n> ${text(block.content.text).replace(/\n/g, "\n> ")}`;
    }
    case "divider":
      return "---";
    case "link":
      return `[${text(block.content.label).replace(/[\[\]]/g, "")}](${block.content.url.replace(/[()\s]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`)})${block.content.description ? ` — ${text(block.content.description)}` : ""}`;
  }
}

function renderPage(page: SnapshotPage, snapshot: DocumentationSnapshot): string {
  const level = page.parentSlug ? 2 : 1;
  const parts = [`${"#".repeat(level)} ${text(page.title)}`];
  const component = page.componentId ? snapshot.components[page.componentId] : null;
  if (component) {
    parts.push(
      `<!-- source: ${component.source.replace(/-->/g, "")}; id: ${component.externalId.replace(/-->/g, "")}${component.size ? `; size: ${size(component.size)}` : ""} -->`,
    );
  }
  for (const { block } of page.blocks) parts.push(renderBlock(block, snapshot, level));
  return parts.join("\n\n");
}

/** One Markdown file: a title, a contents list, then every page in order. */
export function exportMarkdown(snapshot: DocumentationSnapshot): string {
  const lines = [`# ${text(snapshot.designSystem.name)}`];
  if (snapshot.designSystem.description) lines.push(text(snapshot.designSystem.description));
  lines.push(
    `*Exported from DocuMode on ${snapshot.builtAt.slice(0, 10)}. Source: ${snapshot.sources.map((s) => text(s.name)).join(", ") || "none"}.*`,
  );
  const contents = snapshot.pages.map((p) => `${p.parentSlug ? "  " : ""}- ${text(p.title)}`);
  if (contents.length > 0) lines.push("## Contents\n\n" + contents.join("\n"));
  for (const page of snapshot.pages) lines.push(renderPage(page, snapshot));
  return lines.join("\n\n") + "\n";
}
