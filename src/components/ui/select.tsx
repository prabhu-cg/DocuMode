import type * as React from "react";
import { cn } from "@/lib/utils";

/** A native select: accessible and good on phones without extra script. */
function Select({ className, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        "focus-ring h-control rounded-input border border-input bg-background px-3 text-body text-foreground disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

export { Select };
