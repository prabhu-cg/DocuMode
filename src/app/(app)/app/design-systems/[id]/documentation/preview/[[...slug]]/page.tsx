import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { DocsSite } from "@/components/docs/site";
import { TEMPLATES } from "@/components/docs/templates";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getEntitlements, TEMPLATE_IDS, type TemplateId } from "@/modules/billing";
import { buildSnapshot } from "@/modules/publishing";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../../../../context";
import { setTemplateAction } from "../../../../actions";

export const metadata: Metadata = { title: "Preview", robots: { index: false } };

export default async function PreviewPage({
  params,
  searchParams,
}: PageProps<"/app/design-systems/[id]/documentation/preview/[[...slug]]">) {
  const { id, slug } = await params;
  const query = await searchParams;
  const base = `/app/design-systems/${id}/documentation/preview`;
  const { supabase, designSystem, workspace, role } = await loadDesignSystem(
    id,
    base + (slug ? `/${slug.join("/")}` : ""),
  );

  const saved = TEMPLATE_IDS.find((t) => t === designSystem.template) ?? "minimal";
  // Trying a template changes nothing until it is applied.
  const template: TemplateId = TEMPLATE_IDS.find((t) => t === query.template) ?? saved;
  const entitlements = await getEntitlements(supabase, workspace.id);
  const snapshot = await buildSnapshot(supabase, id, {
    includeSuggestions: false,
    branding: entitlements.documoBranding,
    template,
  });
  const hrefFor = (page: string | null) => `${base}${page ? `/${page}` : ""}?template=${template}`;

  const banner = (
    <div className="border-b bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <Button asChild variant="outline" size="sm">
          <Link href={`/app/design-systems/${id}/documentation`}>← Back to editor</Link>
        </Button>
        <p className="font-semibold">Preview</p>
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
              {t === saved && <span className="sr-only"> (current)</span>}
            </Link>
          ))}
        </nav>
        {template !== saved && hasAtLeast(role, "editor") && (
          <ActionForm
            action={setTemplateAction.bind(null, id, template)}
            className="flex items-center gap-2"
          >
            <SubmitButton size="sm">Use {TEMPLATES[template].label}</SubmitButton>
          </ActionForm>
        )}
        {template !== saved && (
          <span className="text-label font-normal text-muted-foreground">
            Trying it out — not applied yet.
          </span>
        )}
        {snapshot.hiddenSuggestions > 0 && (
          <span className="ml-auto text-label font-normal text-muted-foreground">
            {snapshot.hiddenSuggestions} unedited suggestion
            {snapshot.hiddenSuggestions === 1 ? " is" : "s are"} hidden, as on the published site.
          </span>
        )}
      </div>
    </div>
  );

  return (
    <DocsSite
      snapshot={snapshot}
      template={template}
      currentSlug={slug?.[0] ?? null}
      hrefFor={hrefFor}
      assetUrl={(assetId) => `/app/design-systems/${id}/assets/${assetId}`}
      showMissing
      banner={banner}
    />
  );
}
