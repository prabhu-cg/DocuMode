"use client";

import { AlertDialog } from "radix-ui";
import { useActionState, type ReactElement } from "react";
import { FormStatus, SubmitButton } from "@/components/action-form";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";

/** Only destructive actions interrupt. Follows the reference's dialog: paper body, desk footer. */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  action,
}: {
  /** Button text, or a complete control such as an icon button. */
  trigger: string | ReactElement;
  title: string;
  description: string;
  confirmLabel: string;
  action: (previous: ActionState) => Promise<ActionState>;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        {typeof trigger === "string" ? (
          <Button variant="destructive" size="sm">
            {trigger}
          </Button>
        ) : (
          trigger
        )}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-40 bg-scrim" />
        <AlertDialog.Content className="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-card border bg-popover text-popover-foreground shadow-raised">
          <div className="flex flex-col gap-2 p-6">
            <AlertDialog.Title className="font-display text-lead break-words text-foreground">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-muted-foreground">
              {description}
            </AlertDialog.Description>
          </div>
          <form
            action={formAction}
            className="flex flex-wrap justify-end gap-2 border-t bg-surface px-6 py-4"
          >
            <AlertDialog.Cancel asChild>
              <Button variant="outline">Cancel</Button>
            </AlertDialog.Cancel>
            <SubmitButton variant="destructive">{confirmLabel}</SubmitButton>
            <FormStatus state={state} />
          </form>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
