import { z } from "zod";
import { assertAffected, dbError, type Db } from "@/lib/db";
import { parseInput } from "@/lib/errors";

const DisplayName = z
  .string()
  .trim()
  .max(120)
  .transform((value) => value || null);

export async function getProfile(db: Db, userId: string) {
  const { data, error } = await db
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw dbError(error);
  return { displayName: data?.display_name ?? null };
}

export async function updateDisplayName(db: Db, userId: string, input: unknown): Promise<void> {
  const { displayName } = parseInput(z.object({ displayName: DisplayName }), {
    displayName: input,
  });
  const { data, error } = await db
    .from("profiles")
    .update({ display_name: displayName })
    .eq("id", userId)
    .select("id");
  if (error) throw dbError(error);
  assertAffected(data);
}
