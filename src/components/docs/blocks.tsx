import type { ReactNode } from "react";
import { TokenValueText } from "@/components/token-value";
import type { DocBlock } from "@/modules/editing";
import {
  resolveTokens,
  TOKEN_TYPE_LABELS,
  tokenPath,
  type DocumentationSnapshot,
} from "@/modules/publishing";
import type { TemplateStyle } from "./templates";

const size = (s: { width: number; height: number } | null) =>
  s ? `${Math.round(s.width * 100) / 100} × ${Math.round(s.height * 100) / 100} px` : null;

const TONE = {
  info: { label: "Note", cls: "bg-info-soft border-info/30" },
  warning: { label: "Warning", cls: "bg-warning-soft border-warning/30" },
  success: { label: "Success", cls: "bg-success-soft border-success/30" },
  suggestion: { label: "Suggestion", cls: "bg-muted border-border-strong" },
} as const;

export interface BlockContext {
  snapshot: DocumentationSnapshot;
  style: TemplateStyle;
  assetUrl: (assetId: string) => string;
  /** The editor's preview shows an unavailable reference; a public page just leaves it out. */
  showMissing: boolean;
}

function Missing({ ctx, what }: { ctx: BlockContext; what: string }): ReactNode {
  return ctx.showMissing ? (
    <p className="rounded-menu border border-dashed border-border-strong p-3 text-muted-foreground">
      {what} is no longer available.
    </p>
  ) : null;
}

/** Anchor ids for the outline: stable per page, derived from position. */
export const headingId = (index: number) => `h-${index}`;

export function BlockView({
  block,
  ctx,
  headingIndex,
}: {
  block: DocBlock;
  ctx: BlockContext;
  headingIndex: number;
}) {
  const { style, snapshot } = ctx;
  switch (block.type) {
    case "heading": {
      const Tag = block.content.level === 2 ? "h2" : "h3";
      return (
        <Tag
          id={headingId(headingIndex)}
          className={`${block.content.level === 2 ? style.h2 : style.h3} scroll-mt-6 break-words`}
        >
          {block.content.text}
        </Tag>
      );
    }
    case "paragraph":
      return (
        <div className={`${style.paragraph} flex flex-col gap-3 break-words`}>
          {block.content.text.split(/\n{2,}/).map((part, i) => (
            <p key={i} className="whitespace-pre-line">
              {part}
            </p>
          ))}
        </div>
      );
    case "image": {
      if (!snapshot.assets[block.content.assetId]) return <Missing ctx={ctx} what="This image" />;
      return (
        <figure className="flex flex-col gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ctx.assetUrl(block.content.assetId)}
            alt={block.content.alt}
            className="max-h-[32rem] max-w-full rounded-menu border object-contain"
            loading="lazy"
          />
          {block.content.caption && (
            <figcaption className="text-muted-foreground">{block.content.caption}</figcaption>
          )}
        </figure>
      );
    }
    case "component-preview": {
      const component = snapshot.components[block.content.componentId];
      if (!component) return <Missing ctx={ctx} what="This component" />;
      const hasImage = component.previewAssetId && snapshot.assets[component.previewAssetId];
      return (
        <figure className="flex flex-col gap-2">
          <div className="flex min-h-32 items-center justify-center rounded-menu border bg-surface p-6">
            {hasImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={ctx.assetUrl(component.previewAssetId!)}
                alt={`Preview of ${component.name}`}
                className="max-h-72 max-w-full object-contain"
                loading="lazy"
              />
            ) : (
              <p className="text-muted-foreground">
                No preview image was exported for {component.name}.
              </p>
            )}
          </div>
          <figcaption className="text-muted-foreground">
            {block.content.caption ??
              `${component.name}${size(component.size) ? ` · ${size(component.size)}` : ""}`}
          </figcaption>
        </figure>
      );
    }
    case "properties-table": {
      const component = snapshot.components[block.content.componentId];
      if (!component) return <Missing ctx={ctx} what="This component" />;
      if (component.properties.length === 0)
        return <p className="text-muted-foreground">{component.name} has no properties.</p>;
      return (
        <div className="overflow-x-auto rounded-menu border">
          <table className={style.table}>
            <caption className="sr-only">Properties of {component.name}</caption>
            <thead className="bg-surface text-muted-foreground">
              <tr>
                {["Property", "Type", "Default", "Options"].map((h) => (
                  <th key={h} scope="col" className="p-2.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {component.properties.map((p) => (
                <tr key={p.name} className="border-t align-top">
                  <th scope="row" className="p-2.5 font-semibold">
                    {p.name}
                  </th>
                  <td className="p-2.5">{p.type.toLowerCase()}</td>
                  <td className="p-2.5 font-mono">
                    {p.defaultValue === null || p.defaultValue === undefined
                      ? "—"
                      : String(p.defaultValue)}
                  </td>
                  <td className="p-2.5">{p.options?.join(", ") ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "code":
      return (
        <figure className="flex flex-col gap-2">
          <pre className={`${style.codeBlock} overflow-x-auto`}>
            <code lang={block.content.language}>{block.content.code}</code>
          </pre>
          {block.content.caption && (
            <figcaption className="text-muted-foreground">{block.content.caption}</figcaption>
          )}
        </figure>
      );
    case "token-reference": {
      const tokens = resolveTokens(snapshot.tokens, block.content);
      if (tokens.length === 0) return <Missing ctx={ctx} what="This set of tokens" />;
      return (
        <div className="overflow-x-auto rounded-menu border">
          <table className={style.table}>
            <caption className="sr-only">Design tokens</caption>
            <thead className="bg-surface text-muted-foreground">
              <tr>
                {["Token", "Value", "In code"].map((h) => (
                  <th key={h} scope="col" className="p-2.5 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tokens.map((token) => (
                <tr key={token.id} className="border-t align-top">
                  <th scope="row" className="p-2.5 font-normal break-words">
                    {tokenPath(token)}
                    <span className="block text-label font-normal text-muted-foreground">
                      {TOKEN_TYPE_LABELS[token.type] ?? token.type}
                    </span>
                  </th>
                  <td className="p-2.5">
                    <ul className="flex flex-col gap-1">
                      {token.values.map((entry, i) => (
                        <li key={i} className="flex flex-wrap items-center gap-2">
                          {token.values.length > 1 && (
                            <span className="text-label font-normal text-muted-foreground">
                              {entry.mode}
                            </span>
                          )}
                          <TokenValueText
                            type={token.type}
                            entry={
                              entry.kind === "alias"
                                ? { kind: "alias", name: entry.name }
                                : { kind: "literal", value: entry.value }
                            }
                          />
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="p-2.5 font-mono break-all">
                    {token.codeSyntax
                      ? Object.entries(token.codeSyntax).map(([k, v]) => (
                          <span key={k} className="block">
                            {k}: {v}
                          </span>
                        ))
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "do-dont":
      return (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-menu border border-success/40 bg-success-soft p-4">
            <p className="mb-1 font-semibold text-success">Do</p>
            <p className="whitespace-pre-line">{block.content.doText}</p>
          </div>
          <div className="rounded-menu border border-destructive/40 bg-destructive-soft p-4">
            <p className="mb-1 font-semibold text-destructive">Don’t</p>
            <p className="whitespace-pre-line">{block.content.dontText}</p>
          </div>
        </div>
      );
    case "callout": {
      const tone = TONE[block.content.tone];
      return (
        <aside className={`${style.callout} ${tone.cls}`}>
          <p className="font-semibold text-foreground">{block.content.title ?? tone.label}</p>
          <p className="mt-1 whitespace-pre-line text-ink">{block.content.text}</p>
        </aside>
      );
    }
    case "divider":
      return <hr className="border-border-strong" />;
    case "link":
      return (
        <p>
          <a
            href={block.content.url}
            rel="noopener noreferrer"
            target="_blank"
            className="font-semibold text-primary-text underline underline-offset-4 break-words"
          >
            {block.content.label}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          {block.content.description && (
            <span className="block text-muted-foreground">{block.content.description}</span>
          )}
        </p>
      );
  }
}
