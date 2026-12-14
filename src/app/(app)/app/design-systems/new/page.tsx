import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getEntitlements } from "@/modules/billing";
import { hasAtLeast } from "@/modules/workspaces";
import { createDesignSystemAction } from "../../actions";
import { loadWorkspaceApp } from "../../context";
import { DesignSystemFields } from "../design-system-fields";

export const metadata: Metadata = { title: "New design system" };

export default async function NewDesignSystemPage({
  searchParams,
}: PageProps<"/app/design-systems/new">) {
  const params = await searchParams;
  const { supabase, workspace } = await loadWorkspaceApp("/app/design-systems/new");
  const existing = await supabase
    .from("design_systems")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspace.id);
  const entitlements = await getEntitlements(supabase, workspace.id);
  const full =
    entitlements.maxDesignSystems !== null &&
    (existing.count ?? 0) >= entitlements.maxDesignSystems;

  return (
    <div className="max-w-prose">
      <Button asChild variant="link" size="xs" className="mb-3 px-0">
        <Link href="/app/design-systems">All design systems</Link>
      </Button>
      <PageHeader
        title={params.welcome ? "Create your first design system" : "New design system"}
        description={
          params.welcome
            ? `Your workspace “${workspace.name}” is ready. Next: name the design system you want to document, then import it from Figma.`
            : "A design system holds the components, tokens and documentation for one product or brand."
        }
      />
      {!hasAtLeast(workspace.role, "editor") ? (
        <p className="text-muted-foreground">
          Your role in this workspace is read-only. Ask an editor or admin to create one.
        </p>
      ) : full ? (
        <Card>
          <h2 className="font-sans text-title">Design system limit reached</h2>
          <p className="text-muted-foreground">
            The {entitlements.plan} plan includes {entitlements.maxDesignSystems} design system
            {entitlements.maxDesignSystems === 1 ? "" : "s"}, and this workspace has{" "}
            {existing.count}.
          </p>
          <Button asChild variant="outline">
            <Link href="/app/design-systems">Go to your design systems</Link>
          </Button>
        </Card>
      ) : (
        <Card>
          <ActionForm
            action={createDesignSystemAction.bind(null, workspace.slug)}
            className="flex flex-col gap-3"
          >
            <DesignSystemFields />
            <div>
              <SubmitButton>Create design system</SubmitButton>
            </div>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
