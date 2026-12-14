import Link from "next/link";
import type { ReactNode } from "react";
import type { TemplateId } from "@/modules/billing";
import type { DocumentationSnapshot, SnapshotPage } from "@/modules/publishing";
import { BlockView, headingId, type BlockContext } from "./blocks";
import { TEMPLATES } from "./templates";

export interface DocsSiteProps {
  snapshot: DocumentationSnapshot;
  template: TemplateId;
  /** The page to show, or null for the first. */
  currentSlug: string | null;
  hrefFor: (slug: string | null) => string;
  assetUrl: (assetId: string) => string;
  showMissing?: boolean;
  /** The page title's heading level. A site is its own page (h1); embedded in another page it is an h2. */
  titleTag?: "h1" | "h2";
  /** Shown above everything: the preview's toolbar. */
  banner?: ReactNode;
}

function sectionsOf(pages: SnapshotPage[]) {
  return pages
    .filter((p) => !p.parentSlug)
    .map((section) => ({ section, children: pages.filter((p) => p.parentSlug === section.slug) }));
}

/** A documentation website, in one of three templates, from a snapshot. Used by preview and the public site. */
export function DocsSite({
  snapshot,
  template,
  currentSlug,
  hrefFor,
  assetUrl,
  showMissing = false,
  banner,
  titleTag = "h1",
}: DocsSiteProps) {
  const style = TEMPLATES[template];
  const Title = titleTag;
  const pages = snapshot.pages;
  const current = pages.find((p) => p.slug === currentSlug) ?? pages[0];
  const sections = sectionsOf(pages);
  const ctx: BlockContext = { snapshot, style, assetUrl, showMissing };

  if (!current) {
    return (
      <div className={style.shell}>
        <p className="text-muted-foreground">There is nothing to show yet.</p>
      </div>
    );
  }

  const index = pages.findIndex((p) => p.slug === current.slug);
  const previous = pages[index - 1];
  const next = pages[index + 1];
  const children = pages.filter((p) => p.parentSlug === current.slug);
  const outline = current.blocks.flatMap((b, i) =>
    b.block.type === "heading"
      ? [{ id: headingId(i), text: b.block.content.text, level: b.block.content.level }]
      : [],
  );
  const link = (slug: string, text: string) => (
    <Link
      key={slug}
      href={hrefFor(slug)}
      aria-current={slug === current.slug ? "page" : undefined}
      className={`${style.navLink} ${slug === current.slug ? style.navLinkActive : ""}`}
    >
      {text}
    </Link>
  );

  const nav =
    template === "minimal" ? (
      <nav aria-label="Sections" className={style.nav}>
        <Link href={hrefFor(null)} className="mr-2 font-semibold text-foreground">
          {snapshot.designSystem.name}
        </Link>
        {sections.map(({ section, children: kids }) => {
          const active = section.slug === current.slug || kids.some((k) => k.slug === current.slug);
          return (
            <Link
              key={section.slug}
              href={hrefFor(section.slug)}
              aria-current={active ? "page" : undefined}
              className={`${style.navLink} ${active ? style.navLinkActive : ""}`}
            >
              {section.title}
            </Link>
          );
        })}
      </nav>
    ) : (
      <nav aria-label="Pages" className={style.nav}>
        <Link href={hrefFor(null)} className="mb-3 block font-semibold break-words text-foreground">
          {snapshot.designSystem.name}
        </Link>
        {sections.map(({ section, children: kids }) => (
          <div key={section.slug} className="mb-2 flex flex-col">
            {link(section.slug, section.title)}
            {(template === "technical" ||
              kids.some((k) => k.slug === current.slug) ||
              section.slug === current.slug) && (
              <div
                className={
                  template === "technical" ? "ml-3 flex flex-col" : "ml-3 flex flex-col text-body"
                }
              >
                {kids.map((kid) => link(kid.slug, kid.title))}
              </div>
            )}
          </div>
        ))}
      </nav>
    );

  const main = (
    <main id="docs-content" className={style.content}>
      <header className="flex flex-col gap-2">
        {current.parentSlug && (
          <p className="text-muted-foreground">
            {pages.find((p) => p.slug === current.parentSlug)?.title}
          </p>
        )}
        <Title className={`${style.title} break-words`}>{current.title}</Title>
      </header>
      {current.blocks.map((entry, i) => (
        <BlockView key={entry.id} block={entry.block} ctx={ctx} headingIndex={i} />
      ))}
      {current.blocks.length === 0 && (
        <p className="text-muted-foreground">This page has no content yet.</p>
      )}
      {children.length > 0 && (
        <section aria-label="In this section" className="mt-4">
          <h2 className={style.h2}>In this section</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {children.map((kid) => (
              <li key={kid.slug}>
                <Link
                  href={hrefFor(kid.slug)}
                  className="focus-ring block rounded-menu border bg-card p-4 font-semibold hover:border-primary"
                >
                  {kid.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <nav
        aria-label="Previous and next"
        className="mt-8 flex flex-wrap justify-between gap-3 border-t pt-4"
      >
        {previous ? (
          <Link
            href={hrefFor(previous.slug)}
            className="focus-ring rounded-sm text-primary-text underline underline-offset-4"
          >
            ← {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={hrefFor(next.slug)}
            className="focus-ring rounded-sm text-primary-text underline underline-offset-4"
          >
            {next.title} →
          </Link>
        )}
      </nav>
    </main>
  );

  return (
    <div data-template={template} className="min-h-full bg-background text-foreground">
      <a
        href="#docs-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-pill focus:bg-primary focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      {banner}
      <div className={style.shell}>
        {nav}
        {main}
        {template === "technical" && (
          <aside aria-label="On this page" className="hidden xl:block">
            {outline.length > 0 && (
              <div className="sticky top-4">
                <p className="mb-2 font-mono text-label font-semibold text-muted-foreground">
                  On this page
                </p>
                <ul className="flex flex-col gap-1">
                  {outline.map((item) => (
                    <li key={item.id} className={item.level === 3 ? "ml-3" : ""}>
                      <a
                        href={`#${item.id}`}
                        className="focus-ring rounded-sm font-mono text-label font-normal text-muted-foreground hover:text-foreground"
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </div>
      <footer className="border-t px-6 py-6 text-center text-label font-normal text-muted-foreground">
        {snapshot.sources.length > 0 && (
          <p>Documented from {snapshot.sources.map((s) => `“${s.name}”`).join(", ")}.</p>
        )}
        {snapshot.branding && <p className="mt-1">Built with DocuMode</p>}
      </footer>
    </div>
  );
}
