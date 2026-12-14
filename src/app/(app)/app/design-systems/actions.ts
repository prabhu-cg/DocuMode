"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { requireDesignSystem } from "@/modules/auth";
import {
  deleteDesignSystem,
  renameDesignSystem,
  setTemplate,
  updateDesignSystem,
} from "@/modules/design-systems";

// `id` is a bound argument, so it is untrusted: requireDesignSystem resolves it through Row
// Level Security and checks the caller's role before anything happens.

export async function renameDesignSystemAction(
  id: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    await renameDesignSystem(supabase, id, formData.get("name"));
    refresh();
  });
}

export async function updateDesignSystemAction(
  id: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    await updateDesignSystem(supabase, id, {
      name: formData.get("name"),
      description: formData.get("description"),
    });
    refresh();
    return { message: "Saved" };
  });
}

export async function setTemplateAction(id: string, template: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireDesignSystem(id, "editor");
    await setTemplate(supabase, workspace.id, id, template);
    refresh();
    return { message: "Template applied" };
  });
}

export async function deleteDesignSystemAction(id: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "admin");
    await deleteDesignSystem(supabase, id);
    redirect("/app/design-systems");
  });
}
