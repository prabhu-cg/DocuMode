/**
 * Billing and entitlements. Feature code asks about entitlements, never about plan names or a
 * payment provider. No limits are enforced yet: they are a product decision.
 */
export interface Entitlements {
  maxDesignSystems: number | null;
  maxMembers: number | null;
  customDomain: boolean;
}

export interface EntitlementsService {
  forWorkspace(workspaceId: string): Promise<Entitlements>;
}
