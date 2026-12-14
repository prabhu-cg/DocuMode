"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import { rememberWorkspace } from "@/lib/active-workspace";
import type { ActionState } from "@/lib/action-state";
import { requireUser, requireWorkspace } from "@/modules/auth";
import { createWorkspace, deleteWorkspace, renameWorkspace } from "@/modules/workspaces";

export async function createWorkspaceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireUser();
    const slug = await createWorkspace(supabase, formData.get("name"));
    await rememberWorkspace(slug);
    redirect("/app/design-systems/new");
  });
}

export async function renameWorkspaceAction(
  slug: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "admin");
    await renameWorkspace(supabase, workspace.id, formData.get("name"));
    refresh();
  });
}

export async function deleteWorkspaceAction(slug: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "owner");
    await deleteWorkspace(supabase, workspace.id);
    refresh();
  });
}
