import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { Disclosure } from "@/components/disclosure";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requirePageUser } from "@/modules/auth";
import { listWorkspaces } from "@/modules/workspaces";
import { createWorkspaceAction } from "./actions";

export const metadata: Metadata = { title: "Workspaces" };

export default async function WorkspacesPage() {
  const { supabase } = await requirePageUser("/workspaces");
  const workspaces = await listWorkspaces(supabase);

  return (
    <main className="mx-auto max-w-prose px-gutter py-10">
      <PageHeader
        title="Workspaces"
        description={
          workspaces.length === 0
            ? "Create a workspace to start. Your design systems and teammates live in it."
            : null
        }
      />
      {workspaces.length > 0 && (
        <Card className="mb-6 gap-0 p-0">
          <ul>
            {workspaces.map((workspace) => (
              <li key={workspace.id} className="border-t first:border-t-0">
                <Link
                  href={`/w/${workspace.slug}`}
                  className="focus-ring block rounded-card p-4 text-title break-words text-foreground hover:bg-muted"
                >
                  {workspace.name}
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Disclosure
        key={String(workspaces.length === 0)}
        label="New workspace"
        defaultOpen={workspaces.length === 0}
      >
        <Card>
          <h2 className="font-sans text-title">New workspace</h2>
          <ActionForm action={createWorkspaceAction} className="flex flex-wrap items-end gap-3">
            <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required maxLength={120} />
            </div>
            <SubmitButton>Create workspace</SubmitButton>
          </ActionForm>
        </Card>
      </Disclosure>
    </main>
  );
}
