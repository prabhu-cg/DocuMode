"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { getPublicEnv } from "@/lib/env/public";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { requireWorkspace } from "@/modules/auth";
import {
  changeMemberRole,
  createInvitation,
  removeMember,
  revokeInvitation,
} from "@/modules/workspaces";

export async function inviteAction(
  slug: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "admin");
    await enforceRateLimit("invite", workspace.id);
    const { token, email } = await createInvitation(supabase, workspace.id, {
      email: formData.get("email"),
      role: formData.get("role"),
    });
    refresh();
    return {
      message: `Send this link to ${email}. It works once, for 7 days, and is not shown again.`,
      link: new URL(`/invite/${token}`, getPublicEnv().NEXT_PUBLIC_SITE_URL).toString(),
    };
  });
}

export async function revokeInvitationAction(slug: string, id: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "admin");
    await revokeInvitation(supabase, workspace.id, id);
    refresh();
  });
}

export async function changeRoleAction(
  slug: string,
  memberId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "admin");
    await changeMemberRole(supabase, workspace.id, memberId, formData.get("role"));
    refresh();
    return { message: "Role updated" };
  });
}

export async function removeMemberAction(slug: string, memberId: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireWorkspace(slug, "admin");
    await removeMember(supabase, workspace.id, memberId);
    refresh();
  });
}

export async function leaveWorkspaceAction(slug: string, memberId: string): Promise<ActionState> {
  return runAction(async () => {
    // Any member may leave; the database only lets non-admins delete their own row.
    const { supabase, workspace } = await requireWorkspace(slug, "viewer");
    await removeMember(supabase, workspace.id, memberId);
    redirect("/app");
  });
}
