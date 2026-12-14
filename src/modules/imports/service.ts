import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { dbError, type Db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { logError } from "@/lib/errors/log";
import { UPLOAD_LIMITS } from "@/lib/security/limits";
import type { Json } from "@/lib/supabase/database.types";
import { assertWithinComponentAllowance, getEntitlements } from "@/modules/billing";
import { DesignSystemDocument, ImportWarning, CANONICAL_SCHEMA_VERSION } from "@/modules/canonical";
import {
  FIGMA_ADAPTER_ID,
  FIGMA_ADAPTER_VERSION,
  normalisePackage,
  parseFigmaPackage,
  readPackageFiles,
  sourceKeyOf,
} from "@/modules/integrations";
import { canTransition } from "./machine";
import { toAssetRows, toComponentRows, toRelationshipRows, toTokenRows } from "./rows";
import type { ImportStorage } from "./storage";

export interface ImportDeps {
  /** The caller's client: Row Level Security applies. */
  db: Db;
  /** Service role. Used only for writes that are server-only by design. */
  admin: Db;
  storage: ImportStorage;
}

const ChangeCounts = z.strictObject({
  added: z.number(),
  modified: z.number(),
  removed: z.number(),
  unchanged: z.number(),
});
const Item = z.strictObject({
  name: z.string(),
  detail: z.string(),
  status: z.enum(["added", "modified", "unchanged", "removed"]),
});

export const ImportSummary = z.strictObject({
  file: z.strictObject({
    name: z.string(),
    sourceKey: z.string(),
    extractedAt: z.string(),
    generator: z.string(),
  }),
  counts: z.strictObject({
    pages: z.number(),
    components: z.number(),
    variants: z.number(),
    properties: z.number(),
    tokens: z.number(),
    assets: z.number(),
    relationships: z.number(),
  }),
  changes: z.strictObject({ components: ChangeCounts, tokens: ChangeCounts }),
  firstImport: z.boolean(),
  componentsAfter: z.number(),
  items: z.strictObject({
    components: z.array(Item),
    tokens: z.array(Item),
    truncated: z.boolean(),
  }),
  warningCounts: z.strictObject({ info: z.number(), warning: z.number(), error: z.number() }),
  warnings: z.array(ImportWarning),
  warningsTruncated: z.boolean(),
});
export type ImportSummary = z.infer<typeof ImportSummary>;

const MAX_LISTED = 300;
const MAX_WARNINGS = 300;
const OBJECT_NAME = /^[0-9a-f-]{36}\.json$/;

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

async function loadDesignSystem(db: Db, designSystemId: string) {
  const { data, error } = await db
    .from("design_systems")
    .select("id, workspace_id")
    .eq("id", designSystemId)
    .maybeSingle();
  if (error) throw dbError(error);
  if (!data) throw new AppError("not_found", "Design system not found");
  return data;
}

/** A one-time place for the browser to put the file. The path is chosen here, never by the client. */
export async function createUploadTarget(deps: ImportDeps, designSystemId: string) {
  const ds = await loadDesignSystem(deps.db, designSystemId);
  const path = `${ds.workspace_id}/${ds.id}/${randomUUID()}.json`;
  const target = await deps.storage.createSignedUpload("imports", path);
  return { bucket: "imports", ...target };
}

/** Changes between what is stored for a source and what the file now says. */
function diff(
  incoming: { id: string; name: string; hash: string; detail: string }[],
  current: Map<string, { name: string; hash: string | null; removed: boolean }>,
) {
  const counts = { added: 0, modified: 0, removed: 0, unchanged: 0 };
  const items: z.infer<typeof Item>[] = [];
  const seen = new Set<string>();
  for (const entity of incoming) {
    seen.add(entity.id);
    const existing = current.get(entity.id);
    const status =
      !existing || existing.removed
        ? "added"
        : existing.hash === entity.hash
          ? "unchanged"
          : "modified";
    counts[status] += 1;
    items.push({ name: entity.name, detail: entity.detail, status });
  }
  for (const [id, existing] of current) {
    if (seen.has(id) || existing.removed) continue;
    counts.removed += 1;
    items.push({ name: existing.name, detail: "No longer in the file", status: "removed" });
  }
  // Changes first: unchanged items are the least interesting to review.
  const order = { added: 0, modified: 1, removed: 2, unchanged: 3 } as const;
  items.sort((a, b) => order[a.status] - order[b.status]);
  return { counts, items };
}

/**
 * Validates an uploaded package and prepares it for review. Nothing in the design system
 * changes yet: the original is stored as a snapshot and a job waits for the person to confirm.
 * Any failure removes the upload, so the person can simply try again.
 */
export async function stageImport(
  deps: ImportDeps,
  input: { designSystemId: string; objectPath: string; userId: string },
): Promise<{ jobId: string }> {
  const ds = await loadDesignSystem(deps.db, input.designSystemId);
  const prefix = `${ds.workspace_id}/${ds.id}/`;
  const name = input.objectPath.slice(prefix.length);
  // The path came from the browser: it must be a file this design system was offered.
  if (!input.objectPath.startsWith(prefix) || !OBJECT_NAME.test(name)) {
    throw new AppError("validation_failed", "That upload does not belong to this design system.");
  }

  try {
    const bytes = await deps.storage.download(
      "imports",
      input.objectPath,
      UPLOAD_LIMITS.importFileBytes,
    );
    const pkg = parseFigmaPackage(bytes);
    const doc = DesignSystemDocument.parse(normalisePackage(pkg));
    const sourceKey = sourceKeyOf(pkg);

    // The same file again is the same source; a new file becomes a new source.
    const found = await deps.db
      .from("sources")
      .select("id")
      .eq("design_system_id", ds.id)
      .eq("adapter_id", FIGMA_ADAPTER_ID)
      .eq("config->>sourceKey", sourceKey)
      .maybeSingle();
    if (found.error) throw dbError(found.error);
    let source = found.data;
    if (!source) {
      const created = await deps.db
        .from("sources")
        .insert({
          workspace_id: ds.workspace_id,
          design_system_id: ds.id,
          adapter_id: FIGMA_ADAPTER_ID,
          display_name: pkg.source.fileName.slice(0, 160),
          config: { sourceKey, fileName: pkg.source.fileName },
        })
        .select("id")
        .single();
      if (created.error) throw dbError(created.error);
      source = created.data;
    }

    // What is stored now, for the "what will change" view and the plan allowance.
    const [components, tokens, otherComponents] = await Promise.all([
      deps.db
        .from("components")
        .select("external_id, name, content_hash, removed_at")
        .eq("source_id", source.id),
      deps.db
        .from("tokens")
        .select("external_id, name, content_hash, removed_at")
        .eq("source_id", source.id),
      deps.db
        .from("components")
        .select("id", { count: "exact", head: true })
        .eq("design_system_id", ds.id)
        .neq("source_id", source.id)
        .is("removed_at", null),
    ]);
    for (const result of [components, tokens, otherComponents]) {
      if (result.error) throw dbError(result.error);
    }
    const toMap = (
      rows: {
        external_id: string;
        name: string;
        content_hash: string | null;
        removed_at: string | null;
      }[],
    ) =>
      new Map(
        rows.map((r) => [
          r.external_id,
          { name: r.name, hash: r.content_hash, removed: r.removed_at !== null },
        ]),
      );

    const componentRows = toComponentRows(doc);
    const tokenRows = toTokenRows(doc);
    const assetRows = toAssetRows(doc);
    const relationshipRows = toRelationshipRows(doc);

    const componentDiff = diff(
      componentRows.map((c) => ({
        id: c.external_id,
        name: c.name,
        hash: c.content_hash,
        detail: `${c.kind === "component-set" ? "Component set" : "Component"} · ${c.variants.length} variants · ${c.properties.length} properties`,
      })),
      toMap(components.data ?? []),
    );
    const tokenDiff = diff(
      tokenRows.map((t) => ({
        id: t.external_id,
        name: [...t.group_path, t.name].join(" / "),
        hash: t.content_hash,
        detail: t.type,
      })),
      toMap(tokens.data ?? []),
    );

    const componentsAfter = (otherComponents.count ?? 0) + componentRows.length;
    assertWithinComponentAllowance(
      await getEntitlements(deps.db, ds.workspace_id),
      componentsAfter,
    );

    const warnings = doc.warnings;
    const warningCounts = { info: 0, warning: 0, error: 0 };
    for (const warning of warnings) warningCounts[warning.severity] += 1;
    const summary: ImportSummary = {
      file: {
        name: pkg.source.fileName,
        sourceKey,
        extractedAt: pkg.extractedAt,
        generator: `${pkg.generator.name} ${pkg.generator.version}`,
      },
      counts: {
        pages: doc.pages.length,
        components: componentRows.length,
        variants: componentRows.reduce((n, c) => n + c.variants.length, 0),
        properties: componentRows.reduce((n, c) => n + c.properties.length, 0),
        tokens: tokenRows.length,
        assets: assetRows.length,
        relationships: relationshipRows.length,
      },
      changes: { components: componentDiff.counts, tokens: tokenDiff.counts },
      firstImport: (components.data ?? []).length === 0 && (tokens.data ?? []).length === 0,
      componentsAfter,
      items: {
        components: componentDiff.items.slice(0, MAX_LISTED),
        tokens: tokenDiff.items.slice(0, MAX_LISTED),
        truncated: componentDiff.items.length > MAX_LISTED || tokenDiff.items.length > MAX_LISTED,
      },
      warningCounts,
      warnings: warnings.slice(0, MAX_WARNINGS),
      warningsTruncated: warnings.length > MAX_WARNINGS,
    };

    // The original, byte for byte, plus our reading of it. Snapshots never change.
    const checksum = sha256(bytes);
    const existing = await deps.admin
      .from("import_snapshots")
      .select("id")
      .eq("source_id", source.id)
      .eq("checksum_sha256", checksum)
      .eq("adapter_version", FIGMA_ADAPTER_VERSION)
      .maybeSingle();
    if (existing.error) throw dbError(existing.error);

    let snapshotId = existing.data?.id;
    if (snapshotId) {
      await deps.storage.remove("imports", [input.objectPath]); // Same file already held.
    } else {
      snapshotId = randomUUID();
      const canonicalPath = `${ds.workspace_id}/${ds.id}/${snapshotId}.canonical.json`;
      await deps.storage.upload(
        "imports",
        canonicalPath,
        new TextEncoder().encode(JSON.stringify(doc)),
        "application/json",
      );
      const inserted = await deps.admin.from("import_snapshots").insert({
        id: snapshotId,
        workspace_id: ds.workspace_id,
        source_id: source.id,
        adapter_version: FIGMA_ADAPTER_VERSION,
        canonical_schema_version: CANONICAL_SCHEMA_VERSION,
        raw_storage_path: input.objectPath,
        canonical_storage_path: canonicalPath,
        checksum_sha256: checksum,
        byte_size: bytes.length,
        warnings: warnings as unknown as NonNullable<Json>,
        created_by: input.userId,
      });
      if (inserted.error) throw dbError(inserted.error);
    }

    // A newer upload replaces any earlier one still waiting for review.
    await deps.admin
      .from("import_jobs")
      .update({ status: "cancelled", finished_at: new Date().toISOString() })
      .eq("source_id", source.id)
      .eq("status", "queued");

    const job = await deps.admin
      .from("import_jobs")
      .insert({
        workspace_id: ds.workspace_id,
        source_id: source.id,
        snapshot_id: snapshotId,
        status: "queued",
        idempotency_key: randomUUID(),
        requested_by: input.userId,
        summary: summary as unknown as NonNullable<Json>,
      })
      .select("id")
      .single();
    if (job.error) throw dbError(job.error);
    return { jobId: job.data.id };
  } catch (error) {
    // Recoverable: nothing was applied, and the person can upload a corrected file.
    await deps.storage.remove("imports", [input.objectPath]);
    throw error;
  }
}

export async function getImportReview(db: Db, designSystemId: string, jobId: string) {
  const { data, error } = await db
    .from("import_jobs")
    .select(
      "id, status, summary, error_message, snapshot_id, source_id, created_at, finished_at, sources(display_name, design_system_id)",
    )
    .eq("id", jobId)
    .maybeSingle();
  if (error) throw dbError(error);
  if (!data || data.sources?.design_system_id !== designSystemId) return null;
  const summary = ImportSummary.safeParse(data.summary);
  return {
    id: data.id,
    status: data.status,
    errorMessage: data.error_message,
    createdAt: data.created_at,
    finishedAt: data.finished_at,
    sourceName: data.sources?.display_name ?? "Figma file",
    summary: summary.success ? summary.data : null,
  };
}

export async function listImportJobs(db: Db, designSystemId: string, limit = 10) {
  const { data, error } = await db
    .from("import_jobs")
    .select(
      "id, status, error_message, created_at, finished_at, summary, sources!inner(display_name, design_system_id)",
    )
    .eq("sources.design_system_id", designSystemId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw dbError(error);
  return data.map((job) => {
    const summary = ImportSummary.safeParse(job.summary);
    return {
      id: job.id,
      status: job.status,
      errorMessage: job.error_message,
      createdAt: job.created_at,
      finishedAt: job.finished_at,
      sourceName: job.sources.display_name,
      counts: summary.success ? summary.data.counts : null,
    };
  });
}

/** Applies a reviewed import. All-or-nothing; the design system is unchanged if it fails. */
export async function confirmImport(
  deps: ImportDeps,
  input: { designSystemId: string; jobId: string; userId: string },
): Promise<{ counts: Record<string, number> }> {
  const ds = await loadDesignSystem(deps.db, input.designSystemId);
  const review = await getImportReview(deps.db, ds.id, input.jobId);
  if (!review) throw new AppError("not_found", "Import not found");
  if (!canTransition(review.status, "running")) {
    throw new AppError(
      "conflict",
      "This import has already been handled. Upload the file again to retry.",
    );
  }

  // Claim the job: only one confirm can move it out of "queued".
  const claimed = await deps.admin
    .from("import_jobs")
    .update({ status: "running", started_at: new Date().toISOString(), attempts: 1 })
    .eq("id", input.jobId)
    .eq("status", "queued")
    .select("id, source_id, snapshot_id")
    .maybeSingle();
  if (claimed.error) throw dbError(claimed.error);
  if (!claimed.data?.snapshot_id) {
    throw new AppError("conflict", "This import is already being applied.");
  }
  const { source_id: sourceId, snapshot_id: snapshotId } = claimed.data;

  const fail = async (message: string, code: string) => {
    await deps.admin
      .from("import_jobs")
      .update({
        status: "failed",
        error_code: code,
        error_message: message,
        finished_at: new Date().toISOString(),
      })
      .eq("id", input.jobId);
  };

  try {
    const snapshot = await deps.admin
      .from("import_snapshots")
      .select("raw_storage_path, canonical_storage_path")
      .eq("id", snapshotId)
      .single();
    if (snapshot.error) throw dbError(snapshot.error);

    const canonicalBytes = await deps.storage.download(
      "imports",
      snapshot.data.canonical_storage_path,
      UPLOAD_LIMITS.importFileBytes,
    );
    const doc = DesignSystemDocument.parse(JSON.parse(new TextDecoder().decode(canonicalBytes)));

    // Limits are checked again: the design system may have changed since the review.
    const others = await deps.db
      .from("components")
      .select("id", { count: "exact", head: true })
      .eq("design_system_id", ds.id)
      .neq("source_id", sourceId)
      .is("removed_at", null);
    if (others.error) throw dbError(others.error);
    assertWithinComponentAllowance(
      await getEntitlements(deps.db, ds.workspace_id),
      (others.count ?? 0) + doc.components.length,
    );

    // Preview images: stored privately, served only by the application.
    const assets = toAssetRows(doc);
    if (assets.length > 0) {
      const raw = await deps.storage.download(
        "imports",
        snapshot.data.raw_storage_path,
        UPLOAD_LIMITS.importFileBytes,
      );
      const { files } = readPackageFiles(parseFigmaPackage(raw));
      for (const asset of assets) {
        const bytes = files.get(asset.external_id);
        if (!bytes)
          throw new AppError("validation_failed", "A preview image is missing from the file.");
        const path = `${ds.workspace_id}/${ds.id}/${asset.checksum_sha256}.png`;
        await deps.storage.upload("assets", path, bytes, "image/png");
        Object.assign(asset, { storage_path: path, scan_status: "clean" });
      }
    }

    const applied = await deps.admin.rpc("apply_import", {
      p_design_system_id: ds.id,
      p_source_id: sourceId,
      p_snapshot_id: snapshotId,
      p_components: toComponentRows(doc) as unknown as Json,
      p_tokens: toTokenRows(doc) as unknown as Json,
      p_assets: assets as unknown as Json,
      p_relationships: toRelationshipRows(doc) as unknown as Json,
    });
    if (applied.error) throw dbError(applied.error);

    await deps.admin
      .from("import_jobs")
      .update({
        status: "succeeded",
        finished_at: new Date().toISOString(),
        error_code: null,
        error_message: null,
      })
      .eq("id", input.jobId);
    return { counts: z.record(z.string(), z.number()).parse(applied.data) };
  } catch (error) {
    const known = error instanceof AppError && error.code !== "internal";
    if (!known) logError("import.apply_failed", { error, jobId: input.jobId });
    await fail(
      known
        ? (error as AppError).message.slice(0, 480)
        : "The import could not be applied. Nothing was changed. Please try again.",
      known ? (error as AppError).code : "internal",
    );
    throw error;
  }
}

/** Walks away from a reviewed import. Nothing was applied, so nothing needs undoing. */
export async function discardImport(deps: ImportDeps, designSystemId: string, jobId: string) {
  const review = await getImportReview(deps.db, designSystemId, jobId);
  if (!review) throw new AppError("not_found", "Import not found");
  if (!canTransition(review.status, "cancelled")) {
    throw new AppError("conflict", "This import has already been handled.");
  }
  const { error } = await deps.admin
    .from("import_jobs")
    .update({ status: "cancelled", finished_at: new Date().toISOString() })
    .eq("id", jobId)
    .eq("status", "queued");
  if (error) throw dbError(error);
}
