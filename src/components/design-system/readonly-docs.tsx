import Link from "next/link";
import { BasisBadge } from "@/components/docs/basis-badge";
import { BlockView, type BlockContext } from "@/components/docs/blocks";
import { TEMPLATES } from "@/components/docs/templates";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BLOCK_LABELS } from "@/modules/editing";
import type { DocumentationSnapshot } from "@/modules/publishing";

/**
 * Documentation as the editor lays it out, but read-only: every block with what it rests on. Nothing
 * here has a control that changes anything.
 */
export function ReadonlyDocs({
  snapshot,
  currentSlug,
  hrefFor,
  assetUrl,
}: {
  snapshot: DocumentationSnapshot;
  currentSlug: string | null;
  hrefFor: (slug: string) => string;
  assetUrl: (assetId: string) => string;
}) {
  const pages = snapshot.pages;
  const current = pages.find((p) => p.slug === currentSlug) ?? pages[0]!;
  const sections = pages.filter((p) => !p.parentSlug);
  const ctx: BlockContext = { snapshot, style: TEMPLATES.minimal, assetUrl, showMissing: true };
  const prompts = current.blocks.filter((b) => b.basis === "suggested" && !b.edited).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <nav aria-label="Pages" className="flex flex-col gap-4">
        {sections.map((section) => (
          <div key={section.slug}>
            <Link
              href={hrefFor(section.slug)}
              aria-current={section.slug === current.slug ? "page" : undefined}
              className={cn(
                "focus-ring block rounded-pill px-3 py-1.5 font-semibold break-words",
                section.slug === current.slug
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-muted",
              )}
            >
              {section.title}
            </Link>
            <ul className="ml-3 border-l pl-2">
              {pages
                .filter((p) => p.parentSlug === section.slug)
                .map((page) => (
                  <li key={page.slug}>
                    <Link
                      href={hrefFor(page.slug)}
                      aria-current={page.slug === current.slug ? "page" : undefined}
                      className={cn(
                        "focus-ring block rounded-pill px-3 py-1 break-words",
                        page.slug === current.slug
                          ? "bg-accent font-semibold text-accent-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {page.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </nav>

      <section aria-label="Page" className="min-w-0">
        <header className="mb-4">
          <h2 className="font-display text-lead break-words">{current.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-label font-normal text-muted-foreground">
            <Badge variant="outline">/{current.slug}</Badge>
            {prompts > 0 && <Badge variant="warning">{prompts} to write</Badge>}
          </p>
        </header>
        <ol className="flex flex-col gap-3">
          {current.blocks.map((entry, index) => (
            <li key={entry.id}>
              <article
                aria-label={`Block ${index + 1}: ${BLOCK_LABELS[entry.block.type]}`}
                className="rounded-card border bg-card"
              >
                <header className="flex flex-wrap items-center gap-2 border-b bg-surface px-3 py-2">
                  <span className="font-semibold">{BLOCK_LABELS[entry.block.type]}</span>
                  <BasisBadge basis={entry.basis} edited={entry.edited} />
                </header>
                <div className="flex flex-col gap-3 p-4">
                  <BlockView block={entry.block} ctx={ctx} headingIndex={index} />
                </div>
              </article>
            </li>
          ))}
          {current.blocks.length === 0 && (
            <li className="rounded-card border border-dashed border-border-strong p-6 text-muted-foreground">
              This section has no blocks of its own; its pages are in the list on the left.
            </li>
          )}
        </ol>
      </section>
    </div>
  );
}
