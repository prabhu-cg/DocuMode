"use client";

import { useActionState, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ActionState } from "@/lib/action-state";

type Action = (previous: ActionState, formData: FormData) => Promise<ActionState>;

export function ActionForm({
  action,
  className,
  children,
}: {
  action: Action;
  className?: string;
  children: ReactNode;
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className={className}>
      {children}
      <FormStatus state={state} />
    </form>
  );
}

export function FormStatus({ state }: { state: ActionState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="basis-full text-destructive">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="basis-full text-success">
          {state.message}
        </p>
      )}
      {state.link && <CopyField key={state.link} value={state.link} />}
    </>
  );
}

export function SubmitButton(props: React.ComponentProps<typeof Button>) {
  const { pending } = useFormStatus();
  return <Button {...props} type="submit" disabled={pending || props.disabled} />;
}

function CopyField({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex basis-full flex-wrap items-center gap-2">
      <Input
        readOnly
        value={value}
        aria-label="Invitation link"
        className="min-w-0 flex-1 font-mono"
        onFocus={(event) => event.target.select()}
      />
      <Button
        variant="outline"
        onClick={async () => {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        }}
      >
        {copied ? "Copied" : "Copy link"}
      </Button>
    </div>
  );
}
