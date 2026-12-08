import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { AppError, parseInput } from "@/lib/errors";
import { INVITABLE_ROLES, type WorkspaceRole } from "./roles";
import { listMembers } from "./service";

const InviteInput = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(320)),
  role: z.enum(INVITABLE_ROLES),
});

/** 256 random bits, base64url. Also rejects junk before it reaches the database. */
const Token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Returns the link token. It is shown once and only its hash is stored. */
export async function createInvitation(
  db: Db,
  workspaceId: string,
  input: { email: unknown; role: unknown },
): Promise<{ token: string; email: string }> {
  const { email, role } = parseInput(InviteInput, input);
  const members = await listMembers(db, workspaceId);
  if (members.some((member) => member.email === email)) {
    throw new AppError("conflict", "That person is already a member");
  }

  // A new link replaces any outstanding one for the same address.
  const revoked = await db
    .from("workspace_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("workspace_id", workspaceId)
    .eq("email", email)
    .is("accepted_at", null)
    .is("revoked_at", null);
  if (revoked.error) throw dbError(revoked.error);

  const token = randomBytes(32).toString("base64url");
  const { error } = await db
    .from("workspace_invitations")
    .insert({ workspace_id: workspaceId, email, role, token_hash: hashToken(token) });
  if (error) throw dbError(error, "An invitation for that address was just created");
  return { token, email };
}

export async function listPendingInvitations(db: Db, workspaceId: string) {
  const { data, error } = await db
    .from("workspace_invitations")
    .select("id, email, role, expires_at")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .is("revoked_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false });
  if (error) throw dbError(error);
  return data;
}

export async function revokeInvitation(db: Db, workspaceId: string, id: unknown): Promise<void> {
  const invitationId = parseInput(z.object({ id: z.uuid() }), { id }).id;
  const { data, error } = await db
    .from("workspace_invitations")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", invitationId)
    .eq("workspace_id", workspaceId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}

export type InvitationView =
  | { status: "invalid" | "wrong_email" }
  | { status: "ready"; workspaceName: string; role: WorkspaceRole };

export async function getInvitation(db: Db, token: string): Promise<InvitationView> {
  if (!Token.safeParse(token).success) return { status: "invalid" };
  const { data, error } = await db.rpc("get_invitation", { p_token: token });
  if (error) throw dbError(error);
  const row = data[0];
  if (row?.status === "ready" && row.workspace_name && row.invited_role) {
    return { status: "ready", workspaceName: row.workspace_name, role: row.invited_role };
  }
  return { status: row?.status === "wrong_email" ? "wrong_email" : "invalid" };
}

/** Returns the slug of the joined workspace. */
export async function acceptInvitation(db: Db, token: string): Promise<string> {
  const invalid = new AppError("not_found", "This invitation is no longer valid");
  if (!Token.safeParse(token).success) throw invalid;
  const { data, error } = await db.rpc("accept_invitation", { p_token: token });
  if (error) {
    if (error.message.includes("invitation_invalid")) throw invalid;
    throw dbError(error);
  }
  return data;
}
