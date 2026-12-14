"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import { rememberWorkspace } from "@/lib/active-workspace";
import type { ActionState } from "@/lib/action-state";
import { requireUser, requireWorkspace, updateDisplayName } from "@/modules/auth";
import { createDesignSystem } from "@/modules/design-systems";
import { createWorkspace } from "@/modules/workspaces";

/** First step of onboarding: a person with no workspace names one. */
export async function createFirstWorkspaceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireUser();
    const slug = await createWorkspace(supabase, formData.get("name"));
    await rememberWorkspace(slug);
    redirect("/app/design-systems/new?welcome=1");
  });
}

// Bound arguments arrive from the client like any input: every action re-checks the role,
// and Row Level Security checks again underneath.
export async function createDesignSystemAction(
  workspaceSlug: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace, user } = await requireWorkspace(workspaceSlug, "editor");
    const id = await createDesignSystem(
      supabase,
      { workspaceId: workspace.id, userId: user.id },
      { name: formData.get("name"), description: formData.get("description") },
    );
    redirect(`/app/design-systems/${id}/import?welcome=1`);
  });
}

export async function updateProfileAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, user } = await requireUser();
    await updateDisplayName(supabase, user.id, formData.get("displayName"));
    refresh();
    return { message: "Saved" };
  });
}
