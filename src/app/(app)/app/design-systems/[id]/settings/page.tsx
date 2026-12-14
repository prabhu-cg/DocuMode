import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Card } from "@/components/ui/card";
import { getEntitlements } from "@/modules/billing";
import { hasAtLeast } from "@/modules/workspaces";
import { loadDesignSystem } from "../../../context";
import { deleteDesignSystemAction, updateDesignSystemAction } from "../../actions";
import { DesignSystemFields } from "../../design-system-fields";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  params,
}: PageProps<"/app/design-systems/[id]/settings">) {
  const { id } = await params;
  const { supabase, designSystem, workspace, role } = await loadDesignSystem(
    id,
    `/app/design-systems/${id}/settings`,
  );
  const entitlements = await getEntitlements(supabase, workspace.id);
  return (
    <div className="flex max-w-prose flex-col gap-6">
      {hasAtLeast(role, "editor") ? (
        <Card>
          <h2 className="font-sans text-title">Details</h2>
          <ActionForm
            action={updateDesignSystemAction.bind(null, id)}
            className="flex flex-col items-start gap-3 *:w-full"
          >
            <DesignSystemFields name={designSystem.name} description={designSystem.description} />
            <div>
              <SubmitButton variant="outline">Save changes</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      ) : (
        <p className="text-muted-foreground">Your role is read-only.</p>
      )}
      <Card>
        <h2 className="font-sans text-title">Plan</h2>
        <p className="text-muted-foreground">
          This workspace is on the <strong className="text-foreground">{entitlements.plan}</strong>{" "}
          plan: {entitlements.maxDesignSystems ?? "unlimited"} design system, up to{" "}
          {entitlements.maxComponents ?? "unlimited"} components, public hosted documentation,
          Markdown and JSON exports, and DocuMode branding on published sites.
        </p>
      </Card>
      {hasAtLeast(role, "admin") && (
        <Card>
          <h2 className="font-sans text-title">Delete this design system</h2>
          <p className="text-muted-foreground">
            Removes its imported data, documentation and published site. This cannot be undone.
          </p>
          <div>
            <ConfirmDialog
              trigger="Delete design system"
              title={`Delete ${designSystem.name}?`}
              description="Its sources, imported data, documentation and published site are deleted too. This cannot be undone."
              confirmLabel="Delete"
              action={deleteDesignSystemAction.bind(null, id)}
            />
          </div>
        </Card>
      )}
    </div>
  );
}
