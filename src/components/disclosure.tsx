"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/**
 * Keeps a create form out of the way until asked for. `defaultOpen` is for empty states,
 * where creating the first item is the only thing to do.
 */
export function Disclosure({
  label,
  defaultOpen = false,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  return (
    <div>
      {!defaultOpen && (
        <Button
          variant="outline"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
        >
          {open ? "Cancel" : label}
        </Button>
      )}
      <div id={id} hidden={!open && !defaultOpen} className={defaultOpen ? undefined : "mt-4"}>
        {children}
      </div>
    </div>
  );
}
