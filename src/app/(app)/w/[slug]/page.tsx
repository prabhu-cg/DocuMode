import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CardCollection } from "@/components/cards/card-collection";
import { EntityCard } from "@/components/cards/entity-card";
import { listDesignSystems } from "@/modules/design-systems";
import { hasAtLeast } from "@/modules/workspaces";
import {
  createDesignSystemAction,
  deleteDesignSystemAction,
  renameDesignSystemAction,
} from "./actions";
import { DesignSystemFields } from "./design-system-fields";
import { loadWorkspace } from "./load";

export const metadata: Metadata = { title: "Design systems" };

export default async function DesignSystemsPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const { supabase, workspace, role } = await loadWorkspace(slug);
  const systems = await listDesignSystems(supabase, workspace.id);
  const canEdit = hasAtLeast(role, "editor");
  const canDelete = hasAtLeast(role, "admin");

  return (
    <div className="max-w-5xl">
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
          canEdit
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
              href={`/w/${workspace.slug}/design-systems/${system.slug}`}
              name={system.name}
              detail={system.description ?? "No description"}
              editedAt={system.updated_at}
              rename={
                canEdit
                  ? {
                      action: renameDesignSystemAction.bind(null, workspace.slug, system.slug),
                      maxLength: 160,
                    }
                  : undefined
              }
              remove={
                canDelete
                  ? {
                      title: `Delete ${system.name}?`,
                      description:
                        "Its sources, imported data and documentation are deleted too. This cannot be undone.",
                      confirmLabel: "Delete",
                      action: deleteDesignSystemAction.bind(null, workspace.slug, system.slug),
                    }
                  : undefined
              }
            />
          </li>
        ))}
      </CardCollection>
    </div>
  );
}
