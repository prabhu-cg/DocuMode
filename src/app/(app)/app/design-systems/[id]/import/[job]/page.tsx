import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ImportBadge } from "@/components/status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime, plural } from "@/lib/format";
import { getImportReview } from "@/modules/imports";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../../../context";
import { confirmImportAction, discardImportAction } from "../actions";

export const metadata: Metadata = { title: "Review import" };

const CHANGE_VARIANT = {
  added: "success",
  modified: "info",
  removed: "warning",
  unchanged: "secondary",
} as const;
const SEVERITY_VARIANT = { error: "destructive", warning: "warning", info: "info" } as const;

export default async function ReviewImportPage({
  params,
}: PageProps<"/app/design-systems/[id]/import/[job]">) {
  const { id, job: jobId } = await params;
  const { supabase, role } = await loadDesignSystem(
    id,
    `/app/design-systems/${id}/import/${jobId}`,
  );
  const review = await getImportReview(supabase, id, jobId);
  if (!review) notFound();
  const { summary } = review;
  const canEdit = hasAtLeast(role, "editor");

  if (!summary) {
    return (
      <Card>
        <h2 className="font-sans text-title">This import cannot be shown</h2>
        <p className="text-muted-foreground">
          Its summary is missing or unreadable. Upload the file again.
        </p>
        <Button asChild variant="outline">
          <Link href={`/app/design-systems/${id}/import`}>Back to import</Link>
        </Button>
      </Card>
    );
  }

  const gaps = summary.warnings.filter((w) => w.code === "unsupported-property");
  const warnings = summary.warnings.filter((w) => w.code !== "unsupported-property");
  const { components: cc, tokens: tc } = summary.changes;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lead font-display">Review “{summary.file.name}”</h2>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
          <ImportBadge status={review.status} />
          Read {formatDateTime(summary.file.extractedAt)} by {summary.file.generator}
        </p>
      </div>

      {review.status === "succeeded" && (
        <p role="status" className="rounded-card border bg-success-soft p-4 text-success">
          This import has been applied.{" "}
          <Link
            className="underline underline-offset-4"
            href={`/app/design-systems/${id}/components`}
          >
            See the components
          </Link>
        </p>
      )}
      {review.status === "failed" && (
        <p role="alert" className="rounded-card border bg-destructive-soft p-4 text-destructive">
          {review.errorMessage ?? "This import failed."} Nothing was changed.{" "}
          <Link className="underline underline-offset-4" href={`/app/design-systems/${id}/import`}>
            Upload the file again
          </Link>
        </p>
      )}
      {review.status === "cancelled" && (
        <p className="rounded-card border p-4 text-muted-foreground">
          This import was discarded. Nothing was changed.
        </p>
      )}

      <section aria-labelledby="found" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <h3 id="found" className="sr-only">
          What was found
        </h3>
        {[
          [
            "Components",
            summary.counts.components,
            `${plural(summary.counts.variants, "variant")}, ${plural(summary.counts.properties, "property", "properties")}`,
          ],
          ["Design tokens", summary.counts.tokens, "variables and styles"],
          ["Preview images", summary.counts.assets, "stored privately"],
          ["Pages read", summary.counts.pages, `${summary.counts.relationships} relationships`],
        ].map(([label, value, hint]) => (
          <div key={String(label)} className="rounded-card border bg-card p-5">
            <p className="text-label font-normal text-muted-foreground">{label}</p>
            <p className="mt-1 font-display text-headline tabular-nums">{value}</p>
            <p className="mt-1 text-label font-normal text-muted-foreground">{hint}</p>
          </div>
        ))}
      </section>

      <Card>
        <h3 className="font-sans text-title">
          {summary.firstImport ? "This is the first import from this file" : "What will change"}
        </h3>
        <table className="w-full text-left">
          <thead>
            <tr className="text-label font-normal text-muted-foreground">
              <th className="py-1 pr-4 font-semibold">&nbsp;</th>
              <th className="py-1 pr-4 font-semibold">Added</th>
              <th className="py-1 pr-4 font-semibold">Changed</th>
              <th className="py-1 pr-4 font-semibold">Removed</th>
              <th className="py-1 font-semibold">Unchanged</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {(
              [
                ["Components", cc],
                ["Tokens", tc],
              ] as const
            ).map(([label, c]) => (
              <tr key={label} className="border-t">
                <th scope="row" className="py-2 pr-4 font-semibold">
                  {label}
                </th>
                <td className="py-2 pr-4">{c.added}</td>
                <td className="py-2 pr-4">{c.modified}</td>
                <td className="py-2 pr-4">{c.removed}</td>
                <td className="py-2">{c.unchanged}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-muted-foreground">
          Anything no longer in the file is marked removed, not deleted. Documentation you have
          written is never changed by an import.
        </p>
      </Card>

      <section aria-labelledby="warnings">
        <h3 id="warnings" className="mb-2 font-sans text-title">
          Warnings{" "}
          <span className="font-normal text-muted-foreground">
            ({summary.warningCounts.error} errors, {summary.warningCounts.warning} warnings,{" "}
            {summary.warningCounts.info} notes)
          </span>
        </h3>
        {warnings.length === 0 ? (
          <p className="rounded-card border border-dashed border-border-strong p-4 text-muted-foreground">
            No warnings.
          </p>
        ) : (
          <ul className="rounded-card border bg-card">
            {warnings.map((w, index) => (
              <li key={index} className="flex gap-3 border-t p-3 first:border-t-0">
                <Badge variant={SEVERITY_VARIANT[w.severity]}>{w.severity}</Badge>
                <span className="min-w-0 break-words">{w.message}</span>
              </li>
            ))}
          </ul>
        )}
        {summary.warningsTruncated && (
          <p className="mt-2 text-muted-foreground">
            Only the first {summary.warnings.length} warnings are shown.
          </p>
        )}
      </section>

      <section aria-labelledby="gaps">
        <h3 id="gaps" className="mb-2 font-sans text-title">
          Not extracted <span className="font-normal text-muted-foreground">({gaps.length})</span>
        </h3>
        <p className="mb-2 text-muted-foreground">
          The plugin could not read these from Figma, or does not export them. They are kept here
          for the record, never silently dropped.
        </p>
        <ul className="rounded-card border bg-card">
          {gaps.map((w, index) => (
            <li key={index} className="border-t p-3 first:border-t-0 break-words">
              {w.message}
            </li>
          ))}
          {gaps.length === 0 && (
            <li className="p-3 text-muted-foreground">Nothing was reported as unavailable.</li>
          )}
        </ul>
      </section>

      {(["components", "tokens"] as const).map((kind) => (
        <details key={kind} className="rounded-card border bg-card">
          <summary className="focus-ring cursor-pointer rounded-card p-4 font-semibold">
            {kind === "components" ? "Components" : "Tokens"} in this import (
            {summary.items[kind].length}
            {summary.items.truncated ? "+" : ""})
          </summary>
          <ul className="border-t">
            {summary.items[kind].map((item, index) => (
              <li
                key={index}
                className="flex flex-wrap items-center gap-3 border-t p-3 first:border-t-0"
              >
                <span className="min-w-0 flex-1 basis-48 break-words">
                  <span className="block text-foreground">{item.name}</span>
                  <span className="block text-label font-normal text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
                <Badge variant={CHANGE_VARIANT[item.status]}>{item.status}</Badge>
              </li>
            ))}
          </ul>
        </details>
      ))}

      {review.status === "queued" && canEdit && (
        <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center gap-3 border-t bg-background/95 px-1 py-4 backdrop-blur">
          <ActionForm
            action={confirmImportAction.bind(null, id, jobId)}
            className="flex flex-wrap items-center gap-3"
          >
            <SubmitButton>Confirm import</SubmitButton>
          </ActionForm>
          <ActionForm action={discardImportAction.bind(null, id, jobId)}>
            <SubmitButton variant="outline">Discard</SubmitButton>
          </ActionForm>
          <p className="text-muted-foreground">Nothing has been changed yet.</p>
        </div>
      )}
    </div>
  );
}
