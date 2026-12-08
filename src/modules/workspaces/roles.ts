import { z } from "zod";

/** Ordered from least to most privileged. Mirrors the `workspace_role` enum. */
export const WORKSPACE_ROLES = ["viewer", "editor", "admin", "owner"] as const;
export const WorkspaceRole = z.enum(WORKSPACE_ROLES);
export type WorkspaceRole = z.infer<typeof WorkspaceRole>;

export function hasAtLeast(role: WorkspaceRole, required: WorkspaceRole): boolean {
  return WORKSPACE_ROLES.indexOf(role) >= WORKSPACE_ROLES.indexOf(required);
}

/** Ownership is never granted by invitation link. */
export const INVITABLE_ROLES = ["viewer", "editor", "admin"] as const;

export const WorkspaceName = z.string().trim().min(1).max(120);
