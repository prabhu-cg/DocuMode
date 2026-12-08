"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormStatus, SubmitButton } from "@/components/action-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ClockIcon, PencilIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/action-state";
import { EditedAt } from "./edited-at";

type RenameAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

export interface EntityCardProps {
  href: string;
  name: string;
  detail: string;
  editedAt: string;
  /** Omitted when the person's role does not allow it; the server checks again. */
  rename?: { action: RenameAction; maxLength: number };
  remove?: {
    title: string;
    description: string;
    confirmLabel: string;
    action: (previous: ActionState) => Promise<ActionState>;
  };
}

const iconButton =
  "focus-ring flex size-8 items-center justify-center rounded-pill text-muted-foreground hover:bg-muted hover:text-foreground";

export function EntityCard({ href, name, detail, editedAt, rename, remove }: EntityCardProps) {
  const [renaming, setRenaming] = useState(false);
  return (
    <div className="group relative flex min-h-36 flex-col rounded-card border bg-card p-5 transition-colors focus-within:border-primary hover:border-primary">
      {renaming && rename ? (
        <RenameForm name={name} rename={rename} onDone={() => setRenaming(false)} />
      ) : (
        <>
          <h2 className="font-sans text-title break-words">
            {/* The link covers the card, so the whole surface opens it. */}
            <Link href={href} className="rounded-sm after:absolute after:inset-0">
              {name}
            </Link>
          </h2>
          <p className="mt-1 line-clamp-2 text-muted-foreground">{detail}</p>
          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            <span className="flex min-w-0 items-center gap-1.5 text-label font-normal text-muted-foreground">
              <ClockIcon />
              <EditedAt iso={editedAt} />
            </span>
            {/* Shown on hover or keyboard focus, and always where there is no hover. */}
            <span className="relative z-10 flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
              {rename && (
                <button
                  type="button"
                  aria-label={`Rename ${name}`}
                  title="Rename"
                  className={iconButton}
                  onClick={() => setRenaming(true)}
                >
                  <PencilIcon />
                </button>
              )}
              {remove && (
                <ConfirmDialog
                  {...remove}
                  trigger={
                    <button
                      type="button"
                      aria-label={`Delete ${name}`}
                      title="Delete"
                      className={`${iconButton} hover:bg-destructive-soft hover:text-destructive`}
                    >
                      <TrashIcon />
                    </button>
                  }
                />
              )}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

function RenameForm({
  name,
  rename,
  onDone,
}: {
  name: string;
  rename: { action: RenameAction; maxLength: number };
  onDone: () => void;
}) {
  const [state, action] = useActionState(async (previous: ActionState, formData: FormData) => {
    const result = await rename.action(previous, formData);
    if (!result.error) onDone();
    return result;
  }, {});
  return (
    <form
      action={action}
      className="flex flex-col gap-3"
      onKeyDown={(event) => event.key === "Escape" && onDone()}
    >
      <Input
        name="name"
        aria-label={`New name for ${name}`}
        defaultValue={name}
        required
        maxLength={rename.maxLength}
        autoFocus
        onFocus={(event) => event.target.select()}
      />
      <div className="flex flex-wrap gap-2">
        <SubmitButton size="sm">Save</SubmitButton>
        <Button variant="outline" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <FormStatus state={state} />
      </div>
    </form>
  );
}
