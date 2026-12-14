import { Badge } from "@/components/ui/badge";

const IMPORT: Record<
  string,
  { label: string; variant: "success" | "warning" | "info" | "secondary" | "destructive" }
> = {
  queued: { label: "Awaiting review", variant: "info" },
  running: { label: "Importing", variant: "info" },
  succeeded: { label: "Imported", variant: "success" },
  failed: { label: "Failed", variant: "destructive" },
  cancelled: { label: "Discarded", variant: "secondary" },
};

export function ImportBadge({ status }: { status: string | null }) {
  if (!status) return <Badge variant="secondary">Nothing imported</Badge>;
  const { label, variant } = IMPORT[status] ?? { label: status, variant: "secondary" as const };
  return <Badge variant={variant}>{label}</Badge>;
}

export function PublicationBadge({ state }: { state: "published" | "unpublished" | "never" }) {
  if (state === "published") return <Badge variant="success">Published</Badge>;
  if (state === "unpublished") return <Badge variant="secondary">Unpublished</Badge>;
  return <Badge variant="secondary">Not published</Badge>;
}

export function Stat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-card border bg-card p-5">
      <p className="text-label font-normal text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-headline tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-label font-normal text-muted-foreground">{hint}</p>}
    </div>
  );
}
