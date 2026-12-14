import { z } from "zod";
import { dbError, type Db } from "@/lib/db";
import { AppError, parseInput } from "@/lib/errors";
import type { Json } from "@/lib/supabase/database.types";
import { assertCanPublish, getEntitlements } from "@/modules/billing";
import { buildSnapshot, DocumentationSnapshot } from "./snapshot";

export const PublicSlug = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Use at least 3 characters")
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, numbers and single hyphens");

export interface PublicationState {
  live: { id: string; slug: string; version: number; publishedAt: string; template: string } | null;
  versions: number;
}

export async function getPublicationState(
  db: Db,
  designSystemId: string,
): Promise<PublicationState> {
  const { data, error } = await db
    .from("publications")
    .select("id, slug, version, status, published_at, template")
    .eq("design_system_id", designSystemId)
    .order("version", { ascending: false });
  if (error) throw dbError(error);
  const live = data.find((p) => p.status === "published");
  return {
    live: live
      ? {
          id: live.id,
          slug: live.slug,
          version: live.version,
          publishedAt: live.published_at ?? "",
          template: live.template ?? "minimal",
        }
      : null,
    versions: data.length,
  };
}

/**
 * Publishes the documentation as it is now. The published site is a frozen copy: editing
 * afterwards changes nothing public until you publish again. Needs the admin role (the database
 * enforces that too) and a plan that includes public hosting.
 */
export async function publishDocumentation(
  db: Db,
  input: { designSystemId: string; workspaceId: string; slug: unknown },
): Promise<{ id: string; slug: string }> {
  const { slug } = parseInput(z.object({ slug: PublicSlug }), { slug: input.slug });
  const entitlements = await getEntitlements(db, input.workspaceId);
  assertCanPublish(entitlements);

  const snapshot = await buildSnapshot(db, input.designSystemId, {
    includeSuggestions: false,
    branding: entitlements.documoBranding,
  });
  if (snapshot.pages.length === 0) {
    throw new AppError(
      "validation_failed",
      "There is nothing to publish yet. Generate or write some documentation first.",
    );
  }

  const { data, error } = await db.rpc("publish_documentation", {
    p_design_system_id: input.designSystemId,
    p_slug: slug,
    p_template: snapshot.template,
    p_content: snapshot as unknown as NonNullable<Json>,
  });
  if (error) {
    if (error.code === "23505")
      throw new AppError("conflict", "That address is already taken. Choose another.");
    if (error.code === "42501")
      throw new AppError("forbidden", "Only workspace owners and admins can publish.");
    throw dbError(error);
  }
  return { id: data, slug };
}

export async function unpublishDocumentation(db: Db, designSystemId: string): Promise<void> {
  const { data, error } = await db
    .from("publications")
    .update({ status: "unpublished" })
    .eq("design_system_id", designSystemId)
    .eq("status", "published")
    .select("id");
  if (error) throw dbError(error);
  if (!data || data.length === 0) {
    throw new AppError(
      "forbidden",
      "Nothing is published, or you do not have permission to unpublish.",
    );
  }
}

export interface PublicSite {
  publicationId: string;
  designSystemId: string;
  slug: string;
  publishedAt: string;
  snapshot: DocumentationSnapshot;
}

/**
 * The only way public routes read data. `admin` bypasses Row Level Security, so this selects a
 * single published row by its public address and returns the frozen snapshot, nothing else.
 */
export async function getPublicSite(admin: Db, slug: string): Promise<PublicSite | null> {
  const parsed = PublicSlug.safeParse(slug);
  if (!parsed.success) return null;
  const { data, error } = await admin
    .from("publications")
    .select("id, design_system_id, slug, published_at, content")
    .eq("slug", parsed.data)
    .eq("status", "published")
    .eq("visibility", "public")
    .maybeSingle();
  if (error) throw dbError(error);
  if (!data) return null;
  const snapshot = DocumentationSnapshot.safeParse(data.content);
  if (!snapshot.success) return null;
  return {
    publicationId: data.id,
    designSystemId: data.design_system_id,
    slug: data.slug,
    publishedAt: data.published_at ?? "",
    snapshot: snapshot.data,
  };
}

/** The stored location of an image that a published page actually uses. */
export async function getPublicAssetPath(admin: Db, site: PublicSite, assetId: string) {
  if (!site.snapshot.assets[assetId] || !z.uuid().safeParse(assetId).success) return null;
  const { data, error } = await admin
    .from("assets")
    .select("storage_path, media_type, scan_status")
    .eq("id", assetId)
    .eq("design_system_id", site.designSystemId)
    .eq("scan_status", "clean")
    .maybeSingle();
  if (error) throw dbError(error);
  return data ? { path: data.storage_path, mediaType: data.media_type } : null;
}
