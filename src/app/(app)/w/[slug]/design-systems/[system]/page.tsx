import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getDesignSystem } from "@/modules/design-systems";
import { hasAtLeast } from "@/modules/workspaces";
import { deleteDesignSystemAction, updateDesignSystemAction } from "../../actions";
import { DesignSystemFields } from "../../design-system-fields";
import { loadWorkspace } from "../../load";

export const metadata: Metadata = { title: "Design system" };

export default async function DesignSystemPage({
  params,
}: PageProps<"/w/[slug]/design-systems/[system]">) {
  const { slug, system: systemSlug } = await params;
  const { supabase, workspace, role } = await loadWorkspace(
    slug,
    `/design-systems/${encodeURIComponent(systemSlug)}`,
  );
  const system = await getDesignSystem(supabase, workspace.id, systemSlug);
  if (!system) notFound();

  return (
    <div className="max-w-prose">
      <Button asChild variant="link" size="xs" className="mb-3 px-0">
        <Link href={`/w/${workspace.slug}`}>All design systems</Link>
      </Button>
      <PageHeader title={system.name} description={system.description} />
      <p className="mb-8 text-muted-foreground">
        Nothing has been imported. Importing from a Figma link is not available yet.
      </p>
      {hasAtLeast(role, "editor") && (
        <Card className="mb-6">
          <h2 className="font-sans text-title">Details</h2>
          <ActionForm
            action={updateDesignSystemAction.bind(null, workspace.slug, system.slug)}
            className="flex flex-col items-start gap-3 *:w-full"
          >
            <DesignSystemFields name={system.name} description={system.description} />
            <div>
              <SubmitButton variant="outline">Save changes</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      )}
      {hasAtLeast(role, "admin") && (
        <ConfirmDialog
          trigger="Delete design system"
          title={`Delete ${system.name}?`}
          description="Its sources, imported data and documentation are deleted too. This cannot be undone."
          confirmLabel="Delete"
          action={deleteDesignSystemAction.bind(null, workspace.slug, system.slug)}
        />
      )}
    </div>
  );
}
