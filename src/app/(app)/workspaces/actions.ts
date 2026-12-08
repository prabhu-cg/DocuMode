"use server";

import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/modules/auth";
import { createWorkspace } from "@/modules/workspaces";

export async function createWorkspaceAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireUser();
    const slug = await createWorkspace(supabase, formData.get("name"));
    redirect(`/w/${slug}`);
  });
}
