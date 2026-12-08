import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Disclosure } from "@/components/disclosure";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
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

  const empty = systems.length === 0;
  const form = (
    <Card className="max-w-prose">
      <h2 className="font-sans text-title">New design system</h2>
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
  );

  return (
    <div className="max-w-prose">
      <PageHeader
        title="Design systems"
        description={
          empty
            ? "A design system holds the components, tokens and documentation for one product or brand."
            : null
        }
      />
      {empty ? (
        !canEdit && (
          <p className="text-muted-foreground">
            There are none yet. Ask an editor or admin to create one.
          </p>
        )
      ) : (
        <Card className="mb-6 gap-0 p-0">
          <ul>
            {systems.map((system) => (
              <li key={system.id} className="border-t first:border-t-0">
                <Link
                  href={`/w/${workspace.slug}/design-systems/${system.slug}`}
                  className="focus-ring block rounded-card p-4 break-words hover:bg-muted"
                >
                  <span className="block text-title text-foreground">{system.name}</span>
                  <span className="block text-muted-foreground">
                    {system.description ?? "No description"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {canEdit && (
        <Disclosure key={String(empty)} label="New design system" defaultOpen={empty}>
          {form}
        </Disclosure>
      )}
    </div>
  );
}
