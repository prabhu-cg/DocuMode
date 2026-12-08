import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import styles from "./story.module.css";

/** Illustrative data. It shows the intended behaviour; importing is not built yet. */
interface Fact {
  name: string;
  file: string | null;
  /** Appended by the second import; the rest of the line does not change. */
  fileAdded?: string;
  gap?: string;
  holds: string;
  holdsAfter?: string;
  wrote: string | null;
  mono?: boolean;
}

const FACTS: readonly Fact[] = [
  {
    name: "Variants",
    file: "Primary, Outline, Ghost",
    fileAdded: ", Destructive",
    holds: "3 variants",
    holdsAfter: "New: Destructive",
    wrote: "Use one primary button in a view.",
  },
  { name: "Size property", file: "sm, md, lg", holds: "Default md", wrote: "Keep lg for heroes." },
  { name: "Fill", file: "color/primary", holds: "color.primary", wrote: null, mono: true },
  {
    name: "Description",
    file: null,
    gap: "The file has none",
    holds: "Marked unavailable",
    wrote: "The main way to move a task forward.",
  },
  {
    name: "Press motion",
    file: null,
    gap: "Source cannot express it",
    holds: "Marked unsupported",
    wrote: "Scales to 98% while pressed.",
  },
];

const COLUMNS = [
  { id: "file", title: "The file said", note: "Read from your source" },
  { id: "holds", title: "DocuMode holds", note: "The record, with its gaps" },
  { id: "wrote", title: "You wrote", note: "Kept through every import" },
] as const;

/** The three truths about one component. Which state shows is decided by the stage's CSS. */
export function TruthLedger() {
  return (
    <table className="block w-full text-left md:table md:table-fixed">
      <caption className="sr-only">
        Facts about a Button component: what the source file said, what DocuMode holds, and what a
        person wrote.
      </caption>
      <thead className="sr-only md:not-sr-only md:table-header-group">
        <tr className="md:table-row">
          <th scope="col" className="w-36 border-b px-4 py-2 align-bottom">
            <span className="sr-only">Fact</span>
          </th>
          {COLUMNS.map((column) => (
            <th
              key={column.id}
              scope="col"
              className={cn(
                "border-b border-l px-4 py-2 align-bottom font-normal",
                column.id === "wrote" && "bg-surface",
              )}
            >
              <span className="block text-title text-foreground">{column.title}</span>
              <span className="block text-muted-foreground">{column.note}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {FACTS.map((fact, index) => {
          const changing = fact.fileAdded ? styles.changing : undefined;
          const delay = { "--row-delay": `${index * 60}ms` } as React.CSSProperties;
          return (
            <tr key={fact.name} className="block border-t first:border-t-0 md:table-row">
              <th
                scope="row"
                className="block px-4 pt-3 pb-1 text-title text-foreground md:table-cell md:border-t md:py-3 md:align-top"
              >
                {fact.name}
              </th>
              <Cell column="The file said" className={changing}>
                {fact.file === null ? (
                  <Gap>{fact.gap}</Gap>
                ) : fact.fileAdded ? (
                  <span>
                    {fact.file}
                    <span className={styles.after}>{fact.fileAdded}</span>
                  </span>
                ) : (
                  <span className={cn(fact.mono && "font-mono")}>{fact.file}</span>
                )}
              </Cell>
              <Cell column="DocuMode holds" className={changing}>
                <div className={styles.stack} style={delay}>
                  <span className={cn(styles.pending, "text-muted-foreground")} data-from="1">
                    Not recorded yet
                  </span>
                  <div className={styles.arrive} data-from="1">
                    {fact.file === null ? (
                      <Gap>{fact.holds}</Gap>
                    ) : (
                      <span
                        className={cn("inline-flex items-center gap-2", fact.mono && "font-mono")}
                      >
                        {fact.mono && (
                          <span aria-hidden="true" className="size-3 rounded-sm bg-primary" />
                        )}
                        {fact.holds}
                      </span>
                    )}
                    {fact.holdsAfter && (
                      <span className={cn(styles.after, "mt-1 block")}>
                        <Badge variant="warning" className="mr-2">
                          To review
                        </Badge>
                        {fact.holdsAfter}
                      </span>
                    )}
                  </div>
                </div>
              </Cell>
              <Cell column="You wrote" className="bg-surface">
                <div className={styles.stack} style={delay}>
                  <span className={cn(styles.pending, "text-muted-foreground")} data-from="2">
                    Nothing written yet
                  </span>
                  <div className={styles.arrive} data-from="2">
                    {fact.wrote ?? <span className="text-muted-foreground">Nothing added</span>}
                    {fact.wrote && (
                      <span className={cn(styles.after, "ml-2 inline-block")}>
                        <Badge variant="success">Kept</Badge>
                      </span>
                    )}
                  </div>
                </div>
              </Cell>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Gap({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-input border border-dashed border-input px-2 py-0.5 text-muted-foreground">
      {children}
    </span>
  );
}

function Cell({
  column,
  className,
  children,
}: {
  column: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <td
      className={cn(
        "grid grid-cols-[7rem_minmax(0,1fr)] items-baseline px-4 py-1 text-foreground transition-colors duration-500 last:pb-3 md:table-cell md:border-t md:border-l md:py-3 md:align-top md:last:pb-3",
        className,
      )}
    >
      {/* On narrow screens each value carries its column name. */}
      <span aria-hidden="true" className="text-label text-muted-foreground md:hidden">
        {column}
      </span>
      <div>{children}</div>
    </td>
  );
}
