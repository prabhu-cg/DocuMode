import { Badge } from "@/components/ui/badge";
import type { FeatureStatus } from "@/content/features";

/** The one way the website says whether something exists. */
export function Status({ status }: { status: FeatureStatus }) {
  return status === "available" ? (
    <Badge variant="success">Built, not yet open</Badge>
  ) : (
    <Badge variant="outline">Planned</Badge>
  );
}
