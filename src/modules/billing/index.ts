import { dbError, type Db } from "@/lib/db";
import { AppError } from "@/lib/errors";
import {
  entitlementsForPlan,
  type Entitlements,
  type ExportFormat,
  type TemplateId,
} from "./plans";

export * from "./plans";

/**
 * Billing and entitlements. Nothing is billed yet: every workspace is on the Free plan, read from
 * `subscriptions.plan` so a paid plan only needs new rows in plans.ts.
 */
export async function getEntitlements(db: Db, workspaceId: string): Promise<Entitlements> {
  const { data, error } = await db
    .from("subscriptions")
    .select("plan, status")
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (error) throw dbError(error);
  return entitlementsForPlan(data?.plan);
}

const limitError = (message: string) => new AppError("forbidden", message);

export function assertCanCreateDesignSystem(entitlements: Entitlements, existing: number): void {
  const max = entitlements.maxDesignSystems;
  if (max !== null && existing >= max) {
    throw limitError(
      `The ${entitlements.plan} plan includes ${max} design system${max === 1 ? "" : "s"}. ` +
        "Delete one or upgrade to add another.",
    );
  }
}

/** `total` is what the design system would hold after the import. */
export function assertWithinComponentAllowance(entitlements: Entitlements, total: number): void {
  const max = entitlements.maxComponents;
  if (max !== null && total > max) {
    throw limitError(
      `This import would bring the design system to ${total} components. ` +
        `The ${entitlements.plan} plan allows ${max}. Export fewer pages from Figma, or upgrade.`,
    );
  }
}

export function assertCanUseTemplate(entitlements: Entitlements, template: TemplateId): void {
  if (!entitlements.templates.includes(template)) {
    throw limitError("That template is not included in your plan.");
  }
}

export function assertCanExport(entitlements: Entitlements, format: ExportFormat): void {
  if (!entitlements.exportFormats.includes(format)) {
    throw limitError("That export format is not included in your plan.");
  }
}

export function assertCanPublish(entitlements: Entitlements): void {
  if (!entitlements.publicHosting) throw limitError("Public hosting is not included in your plan.");
}
