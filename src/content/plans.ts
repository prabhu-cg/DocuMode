/**
 * Provisional plans. Prices and limits are assumptions, not commitments, and nothing is billed.
 * The pricing page renders only from this file; billing will read the same ids later.
 * `null` limits mean "not decided yet": never show an invented number.
 */
import { PLAN_ENTITLEMENTS } from "@/modules/billing";

export interface Plan {
  id: "free" | "pro" | "studio";
  name: string;
  pricePerMonthGbp: number;
  audience: string;
  includes: readonly string[];
  limits: { designSystems: number | null; components: number | null };
}

export const PRICING_ARE_PROVISIONAL = true;

export const PLANS: readonly Plan[] = [
  {
    id: "free",
    name: "Free",
    pricePerMonthGbp: 0,
    audience: "For trying DocuMode on one system.",
    includes: [
      "One design system",
      "Limited components",
      "Basic documentation editor",
      "Standard templates",
      "Public hosted documentation",
      "Basic exports",
      "DocuMode branding",
    ],
    // Read from the one place the server enforces them, so the page cannot drift from reality.
    limits: {
      designSystems: PLAN_ENTITLEMENTS.free.maxDesignSystems,
      components: PLAN_ENTITLEMENTS.free.maxComponents,
    },
  },
  {
    id: "pro",
    name: "Pro",
    pricePerMonthGbp: 9,
    audience: "For designers maintaining several systems.",
    includes: [
      "Multiple design systems",
      "Expanded component limits",
      "Advanced editing",
      "Additional templates",
      "Import change detection",
      "Private documentation",
      "Expanded exports",
    ],
    limits: { designSystems: null, components: null },
  },
  {
    id: "studio",
    name: "Studio",
    pricePerMonthGbp: 19,
    audience: "For consultants and studios with clients.",
    includes: [
      "Client projects",
      "White-label publishing",
      "Custom domains",
      "Advanced publishing options",
      "Expanded workspace capabilities",
    ],
    limits: { designSystems: null, components: null },
  },
];
