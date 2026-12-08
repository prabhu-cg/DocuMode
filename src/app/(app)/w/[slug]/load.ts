import "server-only";
import { notFound } from "next/navigation";
import { AppError } from "@/lib/errors";
import { requirePageUser, requireWorkspace } from "@/modules/auth";

/** Page-level access check: sign-in redirect, then membership, else 404. */
export async function loadWorkspace(slug: string, path = "") {
  await requirePageUser(`/w/${encodeURIComponent(slug)}${path}`);
  try {
    return await requireWorkspace(slug, "viewer");
  } catch (error) {
    if (error instanceof AppError && error.code === "not_found") notFound();
    throw error;
  }
}
