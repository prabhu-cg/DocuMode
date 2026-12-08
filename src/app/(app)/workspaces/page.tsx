import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { CardCollection } from "@/components/cards/card-collection";
import { EntityCard } from "@/components/cards/entity-card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requirePageUser } from "@/modules/auth";
import { hasAtLeast, listWorkspaceCards } from "@/modules/workspaces";
import { createWorkspaceAction, deleteWorkspaceAction, renameWorkspaceAction } from "./actions";

export const metadata: Metadata = { title: "Workspaces" };

export default async function WorkspacesPage() {
  const { supabase, user } = await requirePageUser("/workspaces");
  const workspaces = await listWorkspaceCards(supabase, user.id);

  return (
    <main className="mx-auto max-w-5xl px-gutter py-12 lg:px-gutter-lg">
      <CardCollection
        title="Workspaces"
        count={{ total: workspaces.length, noun: "workspace" }}
        empty={{
          title: "No workspaces yet",
          hint: "Choose “New workspace” to start. Your design systems and teammates live in it.",
        }}
        create={{
          label: "New workspace",
          form: (
            <ActionForm action={createWorkspaceAction} className="flex flex-col gap-3">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required maxLength={120} />
              <div>
                <SubmitButton>Create workspace</SubmitButton>
              </div>
            </ActionForm>
          ),
        }}
      >
        {workspaces.map((workspace) => (
          <li key={workspace.id}>
            <EntityCard
              href={`/w/${workspace.slug}`}
              name={workspace.name}
              detail={`${workspace.designSystems} design system${workspace.designSystems === 1 ? "" : "s"}`}
              editedAt={workspace.editedAt}
              rename={
                hasAtLeast(workspace.role, "admin")
                  ? { action: renameWorkspaceAction.bind(null, workspace.slug), maxLength: 120 }
                  : undefined
              }
              remove={
                workspace.role === "owner"
                  ? {
                      title: `Delete ${workspace.name}?`,
                      description:
                        "Its design systems, invitations and memberships are permanently deleted for everyone. This cannot be undone.",
                      confirmLabel: "Delete workspace",
                      action: deleteWorkspaceAction.bind(null, workspace.slug),
                    }
                  : undefined
              }
            />
          </li>
        ))}
      </CardCollection>
    </main>
  );
}
