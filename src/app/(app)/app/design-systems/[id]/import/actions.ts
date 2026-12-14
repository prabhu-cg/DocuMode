"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { runAction, runQuery } from "@/lib/action";
import type { ActionState } from "@/lib/action-state";
import { AppError } from "@/lib/errors";
import { UPLOAD_LIMITS } from "@/lib/security/limits";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { recordAuditEvent } from "@/modules/audit";
import { requireDesignSystem } from "@/modules/auth";
import { confirmImport, createUploadTarget, discardImport, stageImport } from "@/modules/imports";
import { importDeps } from "../../../server";

// `id` and the other arguments are bound from the page but arrive from the client: every action
// resolves the design system through Row Level Security and checks the role first.

/** Step 1: a one-time address for the browser to upload the plugin's file to. */
export async function prepareUploadAction(id: string, byteSize: number) {
  return runQuery(async () => {
    const { supabase, user } = await requireDesignSystem(id, "editor");
    if (!Number.isFinite(byteSize) || byteSize <= 0)
      throw new AppError("validation_failed", "That file is empty.");
    if (byteSize > UPLOAD_LIMITS.importFileBytes) {
      throw new AppError(
        "payload_too_large",
        "That file is larger than 50 MB. Export fewer pages from Figma.",
      );
    }
    await enforceRateLimit("upload", user.id);
    return createUploadTarget(importDeps(supabase), id);
  });
}

/** Step 2: read, validate and prepare the uploaded file for review. Changes nothing yet. */
export async function stageImportAction(id: string, objectPath: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, user } = await requireDesignSystem(id, "editor");
    await enforceRateLimit("importStart", user.id);
    const { jobId } = await stageImport(importDeps(supabase), {
      designSystemId: id,
      objectPath,
      userId: user.id,
    });
    redirect(`/app/design-systems/${id}/import/${jobId}`);
  });
}

export async function confirmImportAction(id: string, jobId: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase, user, workspace } = await requireDesignSystem(id, "editor");
    const { counts } = await confirmImport(importDeps(supabase), {
      designSystemId: id,
      jobId,
      userId: user.id,
    });
    await recordAuditEvent({
      workspaceId: workspace.id,
      actorId: user.id,
      action: "import.applied",
      entityType: "import_job",
      entityId: jobId,
      metadata: counts,
    });
    redirect(`/app/design-systems/${id}/components?imported=1`);
  });
}

export async function discardImportAction(id: string, jobId: string): Promise<ActionState> {
  return runAction(async () => {
    const { supabase } = await requireDesignSystem(id, "editor");
    await discardImport(importDeps(supabase), id, jobId);
    redirect(`/app/design-systems/${id}/import`);
  });
}

export async function refreshImportAction(): Promise<void> {
  refresh();
}
