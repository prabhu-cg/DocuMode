import { Badge } from "@/components/ui/badge";

export function BasisBadge({
  basis,
  edited,
}: {
  basis: "extracted" | "suggested" | "authored";
  edited: boolean;
}) {
  if (basis === "extracted") return <Badge variant="info">Extracted from file</Badge>;
  if (basis === "suggested")
    return edited ? (
      <Badge variant="soft">Suggested, edited</Badge>
    ) : (
      <Badge variant="warning">Suggested</Badge>
    );
  return <Badge variant="secondary">Written by you</Badge>;
}
