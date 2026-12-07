import "server-only";
import { z } from "zod";
import { logError, redact } from "@/lib/errors/log";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/database.types";

/**
 * Audit history. Database triggers already record membership, design-system, source and
 * publication changes; use this for events that are not a row change (exports, logins).
 */
const AuditEvent = z.strictObject({
  workspaceId: z.uuid(),
  actorId: z.uuid().nullable(),
  action: z.string().regex(/^[a-z_]+\.[a-z_]+$/),
  entityType: z.string().min(1),
  entityId: z.uuid().nullable().default(null),
  metadata: z.record(z.string(), z.json()).default({}),
});

export async function recordAuditEvent(input: z.input<typeof AuditEvent>): Promise<void> {
  const event = AuditEvent.parse(input);
  const { error } = await createSupabaseAdminClient()
    .from("audit_events")
    .insert({
      workspace_id: event.workspaceId,
      actor_id: event.actorId,
      action: event.action,
      entity_type: event.entityType,
      entity_id: event.entityId,
      // Input is validated JSON, and redaction only replaces values with strings.
      metadata: redact(event.metadata) as NonNullable<Json>,
    });
  if (error) logError("audit.write_failed", { action: event.action, cause: error.message });
}
