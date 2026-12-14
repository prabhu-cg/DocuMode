import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CardCollection } from "@/components/cards/card-collection";
import { EntityCard } from "@/components/cards/entity-card";
import { getEntitlements } from "@/modules/billing";
import { listDesignSystems } from "@/modules/design-systems";
import { hasAtLeast } from "@/modules/workspaces";
import { createDesignSystemAction } from "../actions";
import { loadWorkspaceApp } from "../context";
import { deleteDesignSystemAction, renameDesignSystemAction } from "./actions";
import { DesignSystemFields } from "./design-system-fields";

export const metadata: Metadata = { title: "Design systems" };

export default async function DesignSystemsPage() {
  const { supabase, workspace } = await loadWorkspaceApp("/app/design-systems");
  const [systems, entitlements] = await Promise.all([
    listDesignSystems(supabase, workspace.id),
    getEntitlements(supabase, workspace.id),
  ]);
  const canEdit = hasAtLeast(workspace.role, "editor");
  const canDelete = hasAtLeast(workspace.role, "admin");
  const atLimit =
    entitlements.maxDesignSystems !== null && systems.length >= entitlements.maxDesignSystems;

  return (
    <div>
      <CardCollection
        title="Design systems"
        count={{ total: systems.length, noun: "design system" }}
        empty={{
          title: "No design systems yet",
          hint: canEdit
            ? "A design system holds the components, tokens and documentation for one product or brand."
            : "Ask an editor or admin to create one.",
        }}
        create={
          canEdit && !atLimit
            ? {
                label: "New design system",
                form: (
                  <ActionForm
                    action={createDesignSystemAction.bind(null, workspace.slug)}
                    className="flex flex-col gap-3"
                  >
                    <DesignSystemFields />
                    <div>
                      <SubmitButton>Create design system</SubmitButton>
                    </div>
                  </ActionForm>
                ),
              }
            : undefined
        }
      >
        {systems.map((system) => (
          <li key={system.id}>
            <EntityCard
              href={`/app/design-systems/${system.id}`}
              name={system.name}
              detail={system.description ?? "No description"}
              editedAt={system.updated_at}
              rename={
                canEdit
                  ? { action: renameDesignSystemAction.bind(null, system.id), maxLength: 160 }
                  : undefined
              }
              remove={
                canDelete
                  ? {
                      title: `Delete ${system.name}?`,
                      description:
                        "Its sources, imported data, documentation and published site are deleted too. This cannot be undone.",
                      confirmLabel: "Delete",
                      action: deleteDesignSystemAction.bind(null, system.id),
                    }
                  : undefined
              }
            />
          </li>
        ))}
      </CardCollection>
      {atLimit && canEdit && (
        <p className="mt-4 text-muted-foreground">
          Your {entitlements.plan} plan includes {entitlements.maxDesignSystems} design system
          {entitlements.maxDesignSystems === 1 ? "" : "s"}. Delete one to create another.
        </p>
      )}
    </div>
  );
}
