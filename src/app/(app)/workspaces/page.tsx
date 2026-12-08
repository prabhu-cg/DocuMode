import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PageHeader } from "@/components/page-header";
import { Card, CardTitle } from "@/components/ui/card";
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
        <ul className="mb-8 grid gap-3 sm:grid-cols-2">
          {workspaces.map((workspace) => (
            <li key={workspace.id}>
              <Link href={`/w/${workspace.slug}`} className="focus-ring block rounded-card">
                <Card className="hover:border-primary">
                  <CardTitle className="break-words">{workspace.name}</CardTitle>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Card>
        <h2 className="text-title">New workspace</h2>
        <ActionForm action={createWorkspaceAction} className="flex flex-wrap items-end gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required maxLength={120} />
          </div>
          <SubmitButton>Create workspace</SubmitButton>
        </ActionForm>
      </Card>
    </main>
  );
}
