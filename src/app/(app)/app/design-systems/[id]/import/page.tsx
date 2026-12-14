import type { Metadata } from "next";
import Link from "next/link";
import { ImportBadge } from "@/components/status";
import { Card } from "@/components/ui/card";
import { formatDateTime, plural } from "@/lib/format";
import { getEntitlements } from "@/modules/billing";
import { listImportJobs } from "@/modules/imports";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../../context";
import { ImportUploader } from "./uploader";

export const metadata: Metadata = { title: "Import" };

const FILES = ["manifest.json", "dist/code.js", "dist/ui.html"];

export default async function ImportPage({
  params,
  searchParams,
}: PageProps<"/app/design-systems/[id]/import">) {
  const { id } = await params;
  const { welcome } = await searchParams;
  const { supabase, role, workspace } = await loadDesignSystem(
    id,
    `/app/design-systems/${id}/import`,
  );
  const [jobs, entitlements] = await Promise.all([
    listImportJobs(supabase, id),
    getEntitlements(supabase, workspace.id),
  ]);
  const canEdit = hasAtLeast(role, "editor");

  return (
    <div className="flex flex-col gap-6">
      {welcome && (
        <p role="status" className="rounded-card border bg-primary-soft p-4 text-primary-text">
          Next step: import your design system from Figma.
        </p>
      )}
      <Card>
        <h2 className="font-sans text-title">How importing works</h2>
        <p className="text-muted-foreground">
          A small Figma plugin reads the file you have open and writes a JSON file. You upload that
          file here, check what was found, and confirm. Nothing changes until you confirm, and the
          plugin has no network access.
        </p>
        <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-primary-text">
          <li>
            Get the plugin: in Figma desktop choose{" "}
            <strong>Plugins → Development → Import plugin from manifest…</strong> and select{" "}
            <code className="font-mono">manifest.json</code> from the{" "}
            <code className="font-mono">figma-plugin</code> folder. Not building from source?
            Download{" "}
            {FILES.map((file, index) => (
              <span key={file}>
                {index > 0 && ", "}
                <a
                  className="text-primary-text underline underline-offset-4"
                  href={`/figma-plugin/${file}`}
                  download
                >
                  {file}
                </a>
              </span>
            ))}{" "}
            into one folder, keeping <code className="font-mono">dist/</code>.
          </li>
          <li>
            Open your design-system file in Figma and run <strong>DocuMode Export</strong>.
          </li>
          <li>
            Choose the pages to read, then <strong>Read this file</strong> and{" "}
            <strong>Download export</strong>.
          </li>
          <li>Upload the downloaded file below.</li>
        </ol>
        {entitlements.maxComponents !== null && (
          <p className="text-muted-foreground">
            Your {entitlements.plan} plan allows up to{" "}
            {plural(entitlements.maxComponents, "component")} per design system. Choose fewer pages
            in the plugin if a file has more.
          </p>
        )}
      </Card>

      {canEdit ? (
        <Card>
          <h2 className="font-sans text-title">Upload an export</h2>
          <ImportUploader designSystemId={id} />
        </Card>
      ) : (
        <p className="text-muted-foreground">
          Your role is read-only, so you cannot import. Ask an editor or admin.
        </p>
      )}

      <section aria-labelledby="history">
        <h2 id="history" className="mb-3 font-sans text-title">
          Import history
        </h2>
        {jobs.length === 0 ? (
          <p className="rounded-card border border-dashed border-border-strong p-5 text-muted-foreground">
            No imports yet.
          </p>
        ) : (
          <ul className="rounded-card border bg-card">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center gap-3 border-t p-4 first:border-t-0"
              >
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block break-words text-foreground">{job.sourceName}</span>
                  <span className="block text-label font-normal text-muted-foreground">
                    {formatDateTime(job.finishedAt ?? job.createdAt)}
                    {job.counts
                      ? ` · ${plural(job.counts.components, "component")}, ${plural(job.counts.tokens, "token")}`
                      : ""}
                  </span>
                  {job.errorMessage && (
                    <span className="block text-destructive">{job.errorMessage}</span>
                  )}
                </span>
                <ImportBadge status={job.status} />
                {job.status === "queued" && (
                  <Link
                    href={`/app/design-systems/${id}/import/${job.id}`}
                    className="text-primary-text underline underline-offset-4"
                  >
                    Review
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
