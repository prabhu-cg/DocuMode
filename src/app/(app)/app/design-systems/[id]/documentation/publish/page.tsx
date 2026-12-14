import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TEMPLATES } from "@/components/docs/templates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime, plural } from "@/lib/format";
import { slugify } from "@/lib/slug";
import { getEntitlements } from "@/modules/billing";
import { buildSnapshot, getPublicationState } from "@/modules/publishing";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../../../context";
import { publishAction, unpublishAction } from "../actions";

export const metadata: Metadata = { title: "Publish and export" };

export default async function PublishPage({
  params,
}: PageProps<"/app/design-systems/[id]/documentation/publish">) {
  const { id } = await params;
  const { supabase, designSystem, workspace, role } = await loadDesignSystem(
    id,
    `/app/design-systems/${id}/documentation/publish`,
  );
  const [state, entitlements] = await Promise.all([
    getPublicationState(supabase, id),
    getEntitlements(supabase, workspace.id),
  ]);
  const snapshot = await buildSnapshot(supabase, id, {
    includeSuggestions: false,
    branding: entitlements.documoBranding,
  });
  const canPublish = hasAtLeast(role, "admin");
  const template = TEMPLATES[snapshot.template];
  const suggestedSlug = (state.live?.slug ?? slugify(designSystem.name, "docs")).slice(0, 60);

  return (
    <div className="flex max-w-prose flex-col gap-6">
      <Button asChild variant="link" size="xs" className="px-0">
        <Link href={`/app/design-systems/${id}/documentation`}>← Back to the editor</Link>
      </Button>

      <Card>
        <h2 className="font-sans text-title">Public documentation site</h2>
        {state.live ? (
          <>
            <p className="flex flex-wrap items-center gap-2">
              <Badge variant="success">Published</Badge> version {state.live.version},{" "}
              {formatDateTime(state.live.publishedAt)}
            </p>
            <p>
              Live at{" "}
              <Link
                href={`/d/${state.live.slug}`}
                className="font-mono text-primary-text underline underline-offset-4"
              >
                /d/{state.live.slug}
              </Link>
            </p>
            <p className="text-muted-foreground">
              Edits you make afterwards stay private until you publish again.
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">
            {state.versions > 0
              ? "Unpublished: the public address no longer works."
              : "Not published yet."}
          </p>
        )}
        <dl className="grid gap-1 text-muted-foreground sm:grid-cols-[auto_1fr] sm:gap-x-6">
          <dt>Template</dt>
          <dd className="text-foreground">
            {template.label} —{" "}
            <Link
              className="text-primary-text underline underline-offset-4"
              href={`/app/design-systems/${id}/documentation/preview`}
            >
              preview or change
            </Link>
          </dd>
          <dt>Pages</dt>
          <dd className="text-foreground">
            {plural(snapshot.pages.length, "page")} will be published
          </dd>
          <dt>Left out</dt>
          <dd className="text-foreground">
            {plural(snapshot.hiddenSuggestions, "unedited suggestion")}
          </dd>
        </dl>
        {entitlements.documoBranding && (
          <p className="text-label font-normal text-muted-foreground">
            The {entitlements.plan} plan adds “Built with DocuMode” to the footer.
          </p>
        )}

        {canPublish ? (
          <ActionForm
            action={publishAction.bind(null, id)}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="flex min-w-0 flex-1 basis-56 flex-col gap-2">
              <Label htmlFor="slug">Public address</Label>
              <div className="flex items-center gap-2">
                <span className="font-mono text-muted-foreground">/d/</span>
                <Input
                  id="slug"
                  name="slug"
                  required
                  minLength={3}
                  maxLength={60}
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  defaultValue={suggestedSlug}
                  className="font-mono"
                />
              </div>
            </div>
            <SubmitButton disabled={snapshot.pages.length === 0}>
              {state.live ? "Publish a new version" : "Publish"}
            </SubmitButton>
          </ActionForm>
        ) : (
          <p className="text-muted-foreground">Only workspace owners and admins can publish.</p>
        )}
        {snapshot.pages.length === 0 && (
          <p className="text-muted-foreground">
            There is nothing to publish yet. Generate or write some documentation first.
          </p>
        )}
        {state.live && canPublish && (
          <div>
            <ConfirmDialog
              trigger="Unpublish"
              title="Unpublish this site?"
              description={`/d/${state.live.slug} will stop working immediately. You can publish again at any time.`}
              confirmLabel="Unpublish"
              action={unpublishAction.bind(null, id)}
            />
          </div>
        )}
      </Card>

      <Card>
        <h2 className="font-sans text-title">Export</h2>
        <p className="text-muted-foreground">
          Download everything as it would be published. Markdown is one readable file. JSON keeps
          the full block structure, which blocks were extracted, suggested or written by you, and
          the source ids behind each fact.
        </p>
        <div className="flex flex-wrap gap-2">
          {entitlements.exportFormats.map((format) => (
            <Button key={format} asChild variant="outline">
              <a href={`/app/design-systems/${id}/documentation/export?format=${format}`} download>
                {format === "markdown" ? "Download Markdown" : "Download JSON"}
              </a>
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
}
