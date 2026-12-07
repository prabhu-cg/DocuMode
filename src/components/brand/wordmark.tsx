import { cn } from "@/lib/utils";

/**
 * Typeset product name. DocuMode has no approved logo yet: do not add a mark, icon or
 * substitute symbol here. Replace this component when the approved asset exists.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("text-title font-bold tracking-tight text-foreground", className)}>
      DocuMode
    </span>
  );
}
