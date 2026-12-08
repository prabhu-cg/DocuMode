"use server";

import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { requireUser } from "@/modules/auth";
import { acceptInvitation } from "@/modules/workspaces";

export async function acceptInvitationAction(token: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireUser();
    redirect(`/w/${await acceptInvitation(supabase, token)}`);
  });
}
