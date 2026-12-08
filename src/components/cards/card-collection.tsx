"use client";

import { Dialog } from "radix-ui";
import { useState, type ReactNode } from "react";
import { FolderIcon, PlusIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";

export const CARD_GRID = "grid gap-4 sm:grid-cols-2 xl:grid-cols-3";

/**
 * A titled grid of cards with creation in a dialog, opened from the header button or the dashed
 * tile that ends the grid. Without `create`, it is read-only.
 */
export function CardCollection({
  title,
  count,
  create,
  empty,
  children,
}: {
  title: string;
  count: { total: number; noun: string };
  create?: { label: string; form: ReactNode };
  empty: { title: string; hint: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { total, noun } = count;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline">{title}</h1>
          <p className="mt-1 text-muted-foreground tabular-nums">
            {total} {noun}
            {total === 1 ? "" : "s"}
          </p>
        </div>
        {create && (
          <Dialog.Trigger asChild>
            <Button>
              <PlusIcon />
              {create.label}
            </Button>
          </Dialog.Trigger>
        )}
      </header>

      {total === 0 ? (
        <div className="flex flex-col items-center rounded-card border-2 border-dashed border-border-strong px-6 py-20 text-center">
          <span className="mb-4 flex size-12 items-center justify-center rounded-menu bg-primary-soft text-primary-text">
            <FolderIcon className="size-6" />
          </span>
          <h2 className="font-sans text-title">{empty.title}</h2>
          <p className="mt-1 max-w-sm text-muted-foreground">{empty.hint}</p>
        </div>
      ) : (
        <ul className={CARD_GRID}>
          {children}
          {create && (
            <li>
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="focus-ring flex h-full min-h-36 w-full flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed border-border-strong text-muted-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-text"
              >
                <PlusIcon className="size-6" />
                <span className="font-semibold">{create.label}</span>
              </button>
            </li>
          )}
        </ul>
      )}

      {create && (
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-card border bg-popover text-popover-foreground shadow-raised"
          >
            <div className="flex items-center justify-between gap-4 border-b bg-surface px-6 py-4">
              <Dialog.Title className="font-display text-lead text-foreground">
                {create.label}
              </Dialog.Title>
              <Dialog.Close asChild>
                <Button variant="outline" size="sm">
                  Close
                </Button>
              </Dialog.Close>
            </div>
            <div className="p-6">{create.form}</div>
          </Dialog.Content>
        </Dialog.Portal>
      )}
    </Dialog.Root>
  );
}
