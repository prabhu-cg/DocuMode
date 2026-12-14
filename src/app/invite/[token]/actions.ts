"use server";

import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import { rememberWorkspace } from "@/lib/active-workspace";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/modules/auth";
import { acceptInvitation } from "@/modules/workspaces";

export async function acceptInvitationAction(token: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireUser();
    await rememberWorkspace(await acceptInvitation(supabase, token));
    redirect("/app");
  });
}
