/**
 * The ONE place plan limits live. Feature code asks `getEntitlements`, never about plan names.
 * `null` means unlimited. Changing a number here changes what the server enforces.
 */
/** "unlimited" is internal: for people testing the product. It is not sold and not on the pricing page. */
export const PLAN_IDS = ["free", "unlimited"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

export const TEMPLATE_IDS = ["minimal", "editorial", "technical"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export const EXPORT_FORMATS = ["markdown", "json"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export interface Entitlements {
  plan: PlanId;
  maxDesignSystems: number | null;
  /** Components that are currently in the file, across all of a design system's sources. */
  maxComponents: number | null;
  maxMembers: number | null;
  templates: readonly TemplateId[];
  exportFormats: readonly ExportFormat[];
  publicHosting: boolean;
  /** Free documentation carries a "Built with DocuMode" footer. */
  documoBranding: boolean;
  customDomain: boolean;
}

export const PLAN_ENTITLEMENTS: Record<PlanId, Entitlements> = {
  free: {
    plan: "free",
    maxDesignSystems: 1,
    maxComponents: 50,
    maxMembers: null,
    templates: TEMPLATE_IDS,
    exportFormats: EXPORT_FORMATS,
    publicHosting: true,
    documoBranding: true,
    customDomain: false,
  },
  unlimited: {
    plan: "unlimited",
    maxDesignSystems: null,
    maxComponents: null,
    maxMembers: null,
    templates: TEMPLATE_IDS,
    exportFormats: EXPORT_FORMATS,
    publicHosting: true,
    documoBranding: false,
    // Not built yet, so not offered even here.
    customDomain: false,
  },
};

export function entitlementsForPlan(plan: string | null | undefined): Entitlements {
  // An unknown name is the Free plan, never an open door.
  return PLAN_ENTITLEMENTS[PLAN_IDS.find((id) => id === plan) ?? "free"];
}
