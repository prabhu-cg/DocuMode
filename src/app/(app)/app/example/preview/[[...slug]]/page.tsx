import type { Metadata } from "next";
import Link from "next/link";
import { DocsSite } from "@/components/docs/site";
import { TEMPLATES } from "@/components/docs/templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TEMPLATE_IDS, type TemplateId } from "@/modules/billing";
import { examplePreviewUrl, exampleSnapshot } from "@/modules/example";
import { loadApp } from "../../../context";

export const metadata: Metadata = { title: "Example published site", robots: { index: false } };

export default async function ExamplePreviewPage({
  params,
  searchParams,
}: PageProps<"/app/example/preview/[[...slug]]">) {
  const { slug } = await params;
  const query = await searchParams;
  const base = "/app/example/preview";
  await loadApp(base);
  const template: TemplateId = TEMPLATE_IDS.find((t) => t === query.template) ?? "minimal";
  const snapshot = exampleSnapshot("published", template);

  const banner = (
    <div className="border-b bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <p className="font-semibold">The published site</p>
        <nav aria-label="Template" className="flex flex-wrap gap-1">
          {TEMPLATE_IDS.map((t) => (
            <Link
              key={t}
              href={`${base}${slug ? `/${slug.join("/")}` : ""}?template=${t}`}
              aria-current={t === template ? "true" : undefined}
              className={cn(
                "focus-ring rounded-pill border px-3 py-1",
                t === template
                  ? "border-primary bg-primary-soft font-semibold text-primary-text"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title={TEMPLATES[t].tagline}
            >
              {TEMPLATES[t].label}
            </Link>
          ))}
        </nav>
        <span className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-label font-normal text-muted-foreground">
            {snapshot.hiddenSuggestions} unedited suggestions are left off, as on a real site.
          </span>
          <Button asChild variant="outline" size="sm">
            <a href="/app/example/export?format=markdown" download>
              Markdown
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href="/app/example/export?format=json" download>
              JSON
            </a>
          </Button>
        </span>
      </div>
    </div>
  );

  return (
    <div className="-mx-gutter -my-8 lg:-mx-gutter-lg">
      <DocsSite
        snapshot={snapshot}
        template={template}
        currentSlug={slug?.[0] ?? null}
        hrefFor={(page) => `${base}${page ? `/${page}` : ""}?template=${template}`}
        assetUrl={examplePreviewUrl}
        banner={banner}
        titleTag="h2"
      />
    </div>
  );
}
