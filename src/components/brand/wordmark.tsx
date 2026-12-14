import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * The approved DocuMode logo (public/brand/documode-logo.svg, also the favicon at
 * src/app/icon.svg) beside the typeset name. The logo is decorative here: the name carries the
 * meaning for assistive technology. Do not redraw or recolour the logo.
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {/* SVG: nothing for the image optimiser to do. */}
      <Image src="/brand/documode-logo.svg" alt="" width={49} height={28} unoptimized priority />
      <span className="text-title font-bold tracking-tight text-foreground">DocuMode</span>
    </span>
  );
}
