import type * as React from "react";
import { cn } from "@/lib/utils";

/** A native select, so it stays accessible and good on phones, with our own chevron. */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <span className="relative inline-flex">
      <select
        data-slot="select"
        className={cn(
          "focus-ring h-control w-full appearance-none rounded-input border border-input bg-background pr-9 pl-3 text-body text-foreground disabled:opacity-50",
          className,
        )}
        {...props}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m4 6 4 4 4-4" />
      </svg>
    </span>
  );
}

export { Select };
