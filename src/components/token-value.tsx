import { colorHex, formatLiteral, isColor } from "@/modules/publishing";

/** One token value: a swatch for colours, plain text for everything else. */
export function TokenValueText({
  type,
  entry,
}: {
  type: string;
  entry: { kind: "literal"; value: unknown } | { kind: "alias"; name: string };
}) {
  if (entry.kind === "alias") return <span className="text-muted-foreground">→ {entry.name}</span>;
  const swatch = type === "color" && isColor(entry.value) ? entry.value : null;
  return (
    <span className="inline-flex items-center gap-2">
      {swatch && (
        <span
          aria-hidden="true"
          className="size-4 shrink-0 rounded-sm border border-border-strong"
          style={{ backgroundColor: colorHex(swatch) }}
        />
      )}
      <span className="font-mono">
        {swatch ? colorHex(swatch) : formatLiteral(type, entry.value)}
      </span>
    </span>
  );
}
