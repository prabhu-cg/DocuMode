"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Illustrative data. It shows the intended behaviour; importing is not built yet. */
interface Fact {
  name: string;
  file: string | null;
  fileAfter?: string;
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
    fileAfter: "Primary, Outline, Ghost, Destructive",
    holds: "3 variants",
    holdsAfter: "Destructive is new. Not added until you accept it.",
    wrote: "Use one primary button in a view.",
  },
  {
    name: "Size property",
    file: "sm, md, lg",
    holds: "Property “Size”, default md",
    wrote: "Keep lg for marketing pages.",
  },
  {
    name: "Fill",
    file: "color/primary",
    holds: "color.primary",
    wrote: null,
    mono: true,
  },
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
    gap: "This source cannot express it",
    holds: "Marked unsupported",
    wrote: "Scales to 98% while pressed.",
  },
];

const COLUMNS = [
  { id: "file", title: "The file said", note: "Read from your source, never edited" },
  { id: "holds", title: "DocuMode holds", note: "The record, with its gaps" },
  { id: "wrote", title: "You wrote", note: "Yours, kept through every import" },
] as const;

export function TruthLedger() {
  const [again, setAgain] = useState(false);

  return (
    <figure className="overflow-hidden rounded-card border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-6">
        <p className="text-title text-foreground">Button component</p>
        <div
          role="group"
          aria-label="Import"
          className="flex rounded-pill border bg-background p-1"
        >
          {[
            { label: "First import", value: false },
            { label: "Import again", value: true },
          ].map((option) => (
            <Button
              key={option.label}
              variant="ghost"
              size="xs"
              aria-pressed={again === option.value}
              onClick={() => setAgain(option.value)}
              className="aria-pressed:bg-accent aria-pressed:text-accent-foreground"
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      <table className="block w-full text-left md:table md:table-fixed">
        <caption className="sr-only">
          Facts about a Button component: what the source file said, what DocuMode holds, and what a
          person wrote.
        </caption>
        <thead className="sr-only md:not-sr-only md:table-header-group">
          <tr className="md:table-row">
            <th scope="col" className="w-40 border-b px-6 py-3 align-bottom">
              <span className="sr-only">Fact</span>
            </th>
            {COLUMNS.map((column) => (
              <th
                key={column.id}
                scope="col"
                className={cn(
                  "border-b border-l px-4 py-3 align-bottom font-normal",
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
          {FACTS.map((fact) => {
            const changed = again && Boolean(fact.fileAfter);
            return (
              <tr key={fact.name} className="block border-t first:border-t-0 md:table-row">
                <th
                  scope="row"
                  className="block px-4 pt-4 pb-1 text-title text-foreground md:table-cell md:border-t md:px-6 md:py-4 md:align-top"
                >
                  {fact.name}
                </th>
                <Cell column="The file said" changed={changed}>
                  {fact.file === null ? (
                    <Gap>{fact.gap}</Gap>
                  ) : (
                    <span className={cn(fact.mono && "font-mono")}>
                      {changed ? fact.fileAfter : fact.file}
                    </span>
                  )}
                </Cell>
                <Cell column="DocuMode holds" changed={changed}>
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
                  {changed && (
                    <span className="mt-2 block">
                      <Badge variant="warning" className="mr-2">
                        To review
                      </Badge>
                      {fact.holdsAfter}
                    </span>
                  )}
                </Cell>
                <Cell column="You wrote" authored>
                  {fact.wrote ?? <span className="text-muted-foreground">Nothing added</span>}
                  {again && fact.wrote && (
                    <Badge variant="success" className="ml-2">
                      Kept
                    </Badge>
                  )}
                </Cell>
              </tr>
            );
          })}
        </tbody>
      </table>

      <figcaption className="border-t px-4 py-3 text-muted-foreground sm:px-6">
        <span aria-live="polite">
          {again
            ? "Importing again changed the file column. Nothing you wrote moved. "
            : "Choose “Import again” to see what a change would do. "}
        </span>
        Product preview with made-up data. Importing is planned, not yet built.
      </figcaption>
    </figure>
  );
}

function Gap({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-block rounded-input border border-dashed border-input px-2 py-1 text-muted-foreground">
      {children}
    </span>
  );
}

function Cell({
  column,
  changed,
  authored,
  children,
}: {
  column: string;
  changed?: boolean;
  authored?: boolean;
  children: React.ReactNode;
}) {
  return (
    <td
      className={cn(
        "grid grid-cols-[7rem_minmax(0,1fr)] items-baseline px-4 py-1 text-foreground transition-colors duration-500 last:pb-4 md:table-cell md:border-t md:border-l md:py-4 md:align-top md:last:pb-4",
        authored && "bg-surface",
        changed && "bg-warning-soft",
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
