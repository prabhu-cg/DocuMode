import { dbError, type Db } from "@/lib/db";
import { WorkspaceRole } from "./roles";

export const ACTIVE_WORKSPACE_COOKIE = "documode-workspace";

export interface MembershipView {
  id: string;
  name: string;
  slug: string;
  role: WorkspaceRole;
}

/**
 * The workspaces a person belongs to, and which one is current: the remembered one if they still
 * belong to it, otherwise the oldest. The cookie is a preference, never an authorisation.
 */
export async function resolveActiveWorkspace(
  db: Db,
  userId: string,
  preferredSlug?: string | null,
) {
  const { data, error } = await db
    .from("workspace_members")
    .select("role, created_at, workspaces(id, name, slug)")
    .eq("user_id", userId)
    .order("created_at");
  if (error) throw dbError(error);
  const all: MembershipView[] = data.flatMap((row) =>
    row.workspaces
      ? [
          {
            id: row.workspaces.id,
            name: row.workspaces.name,
            slug: row.workspaces.slug,
            role: WorkspaceRole.parse(row.role),
          },
        ]
      : [],
  );
  const active = all.find((w) => w.slug === preferredSlug) ?? all[0] ?? null;
  return { all, active };
}
