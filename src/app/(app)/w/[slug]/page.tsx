import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PageHeader } from "@/components/page-header";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { listDesignSystems } from "@/modules/design-systems";
import { hasAtLeast } from "@/modules/workspaces";
import { createDesignSystemAction } from "./actions";
import { DesignSystemFields } from "./design-system-fields";
import { loadWorkspace } from "./load";

export const metadata: Metadata = { title: "Design systems" };

export default async function DesignSystemsPage({ params }: PageProps<"/w/[slug]">) {
  const { slug } = await params;
  const { supabase, workspace, role } = await loadWorkspace(slug);
  const systems = await listDesignSystems(supabase, workspace.id);
  const canEdit = hasAtLeast(role, "editor");

  return (
    <>
      <PageHeader title="Design systems" />
      {systems.length === 0 ? (
        <p className="mb-8 text-muted-foreground">
          {canEdit
            ? "No design systems yet. Create the first one below."
            : "No design systems yet. Ask an editor to create one."}
        </p>
      ) : (
        <ul className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {systems.map((system) => (
            <li key={system.id}>
              <Link
                href={`/w/${workspace.slug}/design-systems/${system.slug}`}
                className="focus-ring block h-full rounded-card"
              >
                <Card className="h-full gap-1 break-words hover:border-primary">
                  <CardTitle>{system.name}</CardTitle>
                  {system.description && <CardDescription>{system.description}</CardDescription>}
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <Card className="max-w-prose">
          <h2 className="text-title">New design system</h2>
          <ActionForm
            action={createDesignSystemAction.bind(null, workspace.slug)}
            className="flex flex-col items-start gap-3 *:w-full"
          >
            <DesignSystemFields />
            <div>
              <SubmitButton>Create design system</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
