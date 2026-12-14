import type { Metadata } from "next";
import Link from "next/link";
import { ImportBadge, PublicationBadge, Stat } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { listImportJobs } from "@/modules/imports";
import { getPublicationState } from "@/modules/publishing";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../context";

export const metadata: Metadata = { title: "Design system" };

export default async function OverviewPage({
  params,
  searchParams,
}: PageProps<"/app/design-systems/[id]">) {
  const { id } = await params;
  const { welcome } = await searchParams;
  const { supabase, designSystem, role } = await loadDesignSystem(id, `/app/design-systems/${id}`);
  const head = { count: "exact", head: true } as const;
  const [components, tokens, pages, edited, jobs, publication] = await Promise.all([
    supabase
      .from("components")
      .select("id", head)
      .eq("design_system_id", id)
      .is("removed_at", null),
    supabase.from("tokens").select("id", head).eq("design_system_id", id).is("removed_at", null),
    supabase.from("doc_pages").select("id", head).eq("design_system_id", id),
    // Written or changed by a person: the evidence that someone has edited the documentation.
    supabase
      .from("doc_blocks")
      .select("id, doc_pages!inner(design_system_id)", head)
      .eq("doc_pages.design_system_id", id)
      .not("edited_at", "is", null),
    listImportJobs(supabase, id, 10),
    getPublicationState(supabase, id),
  ]);

  const imported = jobs.some((job) => job.status === "succeeded");
  const generated = (pages.count ?? 0) > 0;
  const steps = [
    {
      label: "Import from Figma",
      done: imported,
      href: `/app/design-systems/${id}/import`,
      hint: "Export your file with the DocuMode plugin and upload it.",
    },
    {
      label: "Review what was extracted",
      done: imported && ((components.count ?? 0) > 0 || (tokens.count ?? 0) > 0),
      href: `/app/design-systems/${id}/components`,
      hint: "Check components and tokens against your file.",
    },
    {
      label: "Generate documentation",
      done: generated,
      href: `/app/design-systems/${id}/documentation`,
      hint: "Create a suggested structure from the imported data.",
    },
    {
      label: "Edit it",
      done: (edited.count ?? 0) > 0,
      href: `/app/design-systems/${id}/documentation`,
      hint: "Write the guidance only your team can.",
    },
    {
      label: "Publish",
      done: publication.live !== null,
      href: `/app/design-systems/${id}/documentation/publish`,
      hint: "Share a public address, or export Markdown or JSON.",
    },
  ];
  const next = steps.findIndex((step) => !step.done);
  const canEdit = hasAtLeast(role, "editor");

  return (
    <div>
      {welcome && (
        <p role="status" className="mb-6 rounded-card border bg-primary-soft p-4 text-primary-text">
          Design system created. Follow the steps below to get from your Figma file to published
          documentation.
        </p>
      )}
      {designSystem.description && (
        <p className="mb-6 max-w-prose text-muted-foreground">{designSystem.description}</p>
      )}

      <section aria-label="Totals" className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Components" value={components.count ?? 0} />
        <Stat label="Design tokens" value={tokens.count ?? 0} />
        <Stat label="Documentation pages" value={pages.count ?? 0} />
        <div className="rounded-card border bg-card p-5">
          <p className="text-label font-normal text-muted-foreground">Status</p>
          <div className="mt-2 flex flex-col items-start gap-2">
            <ImportBadge status={jobs.find((job) => job.status !== "cancelled")?.status ?? null} />
            <PublicationBadge
              state={
                publication.live ? "published" : publication.versions > 0 ? "unpublished" : "never"
              }
            />
          </div>
        </div>
      </section>

      <Card>
        <h2 className="font-sans text-title">Getting started</h2>
        <ol className="flex flex-col gap-3">
          {steps.map((step, index) => (
            <li key={step.label} className="flex flex-wrap items-center gap-3">
              <span
                aria-hidden="true"
                className={`flex size-7 shrink-0 items-center justify-center rounded-pill border text-label ${step.done ? "border-success bg-success-soft text-success" : index === next ? "border-primary bg-primary-soft text-primary-text" : "text-muted-foreground"}`}
              >
                {step.done ? "✓" : index + 1}
              </span>
              <span className="min-w-0 flex-1 basis-56">
                <span className="block font-semibold text-foreground">
                  {step.label}
                  <span className="sr-only">
                    {step.done ? " (done)" : index === next ? " (next)" : ""}
                  </span>
                </span>
                <span className="block text-muted-foreground">{step.hint}</span>
              </span>
              {index === next && (canEdit || index > 1) && (
                <Button asChild size="sm">
                  <Link href={step.href}>Go</Link>
                </Button>
              )}
            </li>
          ))}
        </ol>
      </Card>
      {publication.live && (
        <p className="mt-6 text-muted-foreground">
          Published at{" "}
          <Link
            href={`/d/${publication.live.slug}`}
            className="text-primary-text underline underline-offset-4"
          >
            /d/{publication.live.slug}
          </Link>
          .
        </p>
      )}
    </div>
  );
}
