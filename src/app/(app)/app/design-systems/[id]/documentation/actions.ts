"use server";

import { createHash, randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { runAction, runQuery } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { dbError } from "@/lib/db";
import { AppError, parseInput } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { recordAuditEvent } from "@/modules/audit";
import { requireDesignSystem } from "@/modules/auth";
import { generateDocumentation } from "@/modules/generation";
import { createPage, deletePage, renamePage, saveBlocks } from "@/modules/editing";
import { createSupabaseImportStorage } from "@/modules/imports";
import { publishDocumentation, unpublishDocumentation } from "@/modules/publishing";

// Every argument is untrusted: each action resolves the design system through Row Level Security
// and checks the caller's role first.

export async function generateAction(id: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireDesignSystem(id, "editor");
    const result = await generateDocumentation(supabase, {
      designSystemId: id,
      workspaceId: workspace.id,
    });
    refresh();
    const parts = [
      result.pagesCreated > 0 ? `${result.pagesCreated} pages created` : null,
      result.pagesRefreshed > 0 ? `${result.pagesRefreshed} refreshed` : null,
      result.pagesKept > 0 ? `${result.pagesKept} you have edited left as they are` : null,
    ].filter(Boolean);
    return {
      message:
        parts.length > 0 ? `Done: ${parts.join(", ")}.` : "Already up to date. Nothing changed.",
    };
  });
}

export async function savePageAction(
  id: string,
  pageId: string,
  expectedVersion: string,
  blocks: { id?: string | undefined; type: string; content: unknown }[],
) {
  return runQuery(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    const saved = await saveBlocks(supabase, {
      designSystemId: id,
      pageId,
      expectedVersion,
      blocks,
    });
    refresh();
    return saved;
  });
}

export async function createPageAction(
  id: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace } = await requireDesignSystem(id, "editor");
    const parent = String(formData.get("parent") ?? "");
    const page = await createPage(
      supabase,
      { designSystemId: id, workspaceId: workspace.id },
      { parentId: parent === "" ? null : parent, title: formData.get("title") },
    );
    redirect(`/app/design-systems/${id}/documentation?page=${page.id}`);
  });
}

export async function renamePageAction(
  id: string,
  pageId: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    await renamePage(supabase, id, pageId, formData.get("title"));
    refresh();
    return { message: "Renamed" };
  });
}

export async function deletePageAction(id: string, pageId: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    await deletePage(supabase, id, pageId);
    redirect(`/app/design-systems/${id}/documentation`);
  });
}

// ── Images ──────────────────────────────────────────────────────────────

const IMAGE_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

function sniff(bytes: Uint8Array): keyof typeof IMAGE_TYPES | null {
  const is = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  if (is(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (is(0xff, 0xd8, 0xff)) return "image/jpeg";
  if (
    is(0x52, 0x49, 0x46, 0x46) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
    return "image/webp";
  return null;
}

/** An image for an Image block goes straight to storage, like imports (request bodies are capped). */
export async function prepareImageUploadAction(id: string, byteSize: number, mediaType: string) {
  return runQuery(async () => {
    const { user, workspace } = await requireDesignSystem(id, "editor");
    if (!(mediaType in IMAGE_TYPES))
      throw new AppError("validation_failed", "Use a PNG, JPEG or WebP image.");
    if (!Number.isFinite(byteSize) || byteSize <= 0 || byteSize > MAX_IMAGE_BYTES) {
      throw new AppError("payload_too_large", "Images can be up to 4 MB.");
    }
    await enforceRateLimit("upload", user.id);
    const ext = IMAGE_TYPES[mediaType as keyof typeof IMAGE_TYPES];
    const path = `${workspace.id}/${id}/uploads/${randomUUID()}.${ext}`;
    const target = await createSupabaseImportStorage().createSignedUpload("assets", path);
    return { bucket: "assets", ...target };
  });
}

/** Checks what was actually uploaded (not what the browser claimed) before it can ever be shown. */
export async function registerImageAction(id: string, path: string, name: string) {
  return runQuery(async () => {
    const { workspace } = await requireDesignSystem(id, "editor");
    const prefix = `${workspace.id}/${id}/uploads/`;
    if (
      !path.startsWith(prefix) ||
      !/^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(path.slice(prefix.length))
    ) {
      throw new AppError("validation_failed", "That upload does not belong to this design system.");
    }
    const storage = createSupabaseImportStorage();
    try {
      const bytes = await storage.download("assets", path, MAX_IMAGE_BYTES);
      // The extension was chosen by the server from the declared type; the bytes must agree.
      const mediaType = sniff(bytes);
      if (!mediaType || IMAGE_TYPES[mediaType] !== path.slice(path.lastIndexOf(".") + 1)) {
        throw new AppError("unsafe_content", "That file is not a PNG, JPEG or WebP image.");
      }
      const { data, error } = await createSupabaseAdminClient()
        .from("assets")
        .insert({
          workspace_id: workspace.id,
          design_system_id: id,
          name: parseInput(z.string().trim().min(1).max(200), name.slice(0, 200) || "Image"),
          media_type: mediaType,
          storage_path: path,
          byte_size: bytes.length,
          checksum_sha256: createHash("sha256").update(bytes).digest("hex"),
          scan_status: "clean",
          provenance: { kind: "upload" },
        })
        .select("id")
        .single();
      if (error) throw dbError(error);
      return { assetId: data.id };
    } catch (error) {
      await storage.remove("assets", [path]);
      throw error;
    }
  });
}

// ── Publishing ──────────────────────────────────────────────────────────

export async function publishAction(
  id: string,
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, workspace, user } = await requireDesignSystem(id, "admin");
    const { slug } = await publishDocumentation(supabase, {
      designSystemId: id,
      workspaceId: workspace.id,
      slug: formData.get("slug"),
    });
    await recordAuditEvent({
      workspaceId: workspace.id,
      actorId: user.id,
      action: "documentation.published",
      entityType: "design_system",
      entityId: id,
      metadata: { slug },
    });
    refresh();
    return { message: `Published at /d/${slug}` };
  });
}

export async function unpublishAction(id: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "admin");
    await unpublishDocumentation(supabase, id);
    refresh();
    return { message: "Unpublished. The public address no longer works." };
  });
}
