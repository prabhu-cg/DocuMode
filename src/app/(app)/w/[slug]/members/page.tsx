import type { Metadata } from "next";
import { ActionForm, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  hasAtLeast,
  INVITABLE_ROLES,
  listMembers,
  listPendingInvitations,
  WORKSPACE_ROLES,
} from "@/modules/workspaces";
import {
  changeRoleAction,
  inviteAction,
  leaveWorkspaceAction,
  removeMemberAction,
  revokeInvitationAction,
} from "../actions";
import { loadWorkspace } from "../load";

export const metadata: Metadata = { title: "Members" };

const label = (role: string) => role[0]!.toUpperCase() + role.slice(1);

export default async function MembersPage({ params }: PageProps<"/w/[slug]/members">) {
  const { slug } = await params;
  const { supabase, workspace, role, user } = await loadWorkspace(slug, "/members");
  const isAdmin = hasAtLeast(role, "admin");
  const members = await listMembers(supabase, workspace.id);
  const invitations = isAdmin ? await listPendingInvitations(supabase, workspace.id) : [];
  // Only owners may manage owners.
  const assignable = role === "owner" ? WORKSPACE_ROLES : INVITABLE_ROLES;
  // The database refuses to remove the last owner, so do not offer what can only fail.
  const soleOwner = members.filter((member) => member.role === "owner").length === 1;

  return (
    <div className="max-w-prose">
      <PageHeader
        title="Members"
        description="Viewers read. Editors also change design systems. Admins also invite and remove people."
      />
      <Card className="mb-6 p-0">
        <ul>
          {members.map((member) => {
            const isSelf = member.userId === user.id;
            const lastOwner = soleOwner && member.role === "owner";
            const manageable =
              isAdmin && !lastOwner && (role === "owner" || member.role !== "owner");
            return (
              <li
                key={member.id}
                className="flex flex-wrap items-center gap-3 border-t p-4 first:border-t-0"
              >
                <span className="min-w-0 flex-1 basis-48 break-words text-foreground">
                  {member.email} {isSelf && <Badge variant="secondary">You</Badge>}
                </span>
                {manageable ? (
                  <ActionForm
                    action={changeRoleAction.bind(null, workspace.slug, member.id)}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <Select
                      name="role"
                      aria-label={`Role for ${member.email}`}
                      defaultValue={member.role}
                    >
                      {assignable.map((option) => (
                        <option key={option} value={option}>
                          {label(option)}
                        </option>
                      ))}
                    </Select>
                    <SubmitButton variant="outline" size="sm">
                      Update
                    </SubmitButton>
                  </ActionForm>
                ) : (
                  <Badge variant="outline">{label(member.role)}</Badge>
                )}
                {isSelf && !lastOwner ? (
                  <ConfirmDialog
                    trigger="Leave"
                    title={`Leave ${workspace.name}?`}
                    description="You will lose access until someone invites you again."
                    confirmLabel="Leave workspace"
                    action={leaveWorkspaceAction.bind(null, workspace.slug, member.id)}
                  />
                ) : (
                  manageable && (
                    <ConfirmDialog
                      trigger="Remove"
                      title={`Remove ${member.email}?`}
                      description="They lose access to this workspace immediately."
                      confirmLabel="Remove member"
                      action={removeMemberAction.bind(null, workspace.slug, member.id)}
                    />
                  )
                )}
              </li>
            );
          })}
        </ul>
      </Card>
      {soleOwner && role === "owner" && (
        <p className="-mt-3 mb-6 text-muted-foreground">
          You are the only owner. Make someone else an owner before you leave.
        </p>
      )}

      {isAdmin && (
        <Card className="mb-6">
          <h2 className="font-sans text-title">Invite a teammate</h2>
          <ActionForm
            action={inviteAction.bind(null, workspace.slug)}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="flex min-w-0 flex-1 basis-48 flex-col gap-2">
              <Label htmlFor="email">Email address</Label>
              <Input id="email" name="email" type="email" required />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="role">Role</Label>
              <Select id="role" name="role" defaultValue="editor">
                {INVITABLE_ROLES.map((option) => (
                  <option key={option} value={option}>
                    {label(option)}
                  </option>
                ))}
              </Select>
            </div>
            <SubmitButton>Create link</SubmitButton>
          </ActionForm>
        </Card>
      )}

      {invitations.length > 0 && (
        <Card>
          <h2 className="font-sans text-title">Pending invitations</h2>
          <ul className="flex flex-col gap-3">
            {invitations.map((invitation) => (
              <li key={invitation.id} className="flex flex-wrap items-center gap-3">
                <span className="min-w-0 flex-1 basis-48 break-words">
                  <span className="block text-foreground">{invitation.email}</span>
                  <span className="block text-muted-foreground">
                    {label(invitation.role)}, expires{" "}
                    {new Date(invitation.expires_at).toLocaleDateString("en-GB", {
                      day: "numeric",
                      month: "long",
                      timeZone: "UTC",
                    })}
                  </span>
                </span>
                <ConfirmDialog
                  trigger="Revoke"
                  title="Revoke this invitation?"
                  description={`The link sent to ${invitation.email} will stop working.`}
                  confirmLabel="Revoke"
                  action={revokeInvitationAction.bind(null, workspace.slug, invitation.id)}
                />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
