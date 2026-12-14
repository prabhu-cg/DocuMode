/**
 * Import processing: capture → store snapshot → normalise → compare → apply.
 * Contracts only in Phase 0.
 */
export const IMPORT_JOB_STATUSES = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "cancelled",
] as const;
export type ImportJobStatus = (typeof IMPORT_JOB_STATUSES)[number];

const TRANSITIONS: Record<ImportJobStatus, readonly ImportJobStatus[]> = {
  queued: ["running", "cancelled"],
  running: ["succeeded", "failed", "cancelled"],
  succeeded: [],
  failed: ["queued"],
  cancelled: [],
};

export function canTransition(from: ImportJobStatus, to: ImportJobStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

/** A reviewable difference between two imports. Users accept or reject each one. */
export interface ImportChange {
  entityType: "component" | "token" | "asset";
  externalId: string;
  kind: "added" | "modified" | "removed";
  decision: "pending" | "accepted" | "rejected";
}
