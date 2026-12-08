import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const CONTAINER = "mx-auto w-full max-w-marketing px-gutter lg:px-gutter-lg";

/** Bands alternate desk and paper, separated by a hairline. */
export function Band({
  tone = "paper",
  id,
  className,
  children,
}: {
  tone?: "paper" | "desk";
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={cn("scroll-mt-20 border-t", tone === "desk" && "bg-surface")}>
      <div className={cn(CONTAINER, "py-16 sm:py-section", className)}>{children}</div>
    </section>
  );
}

export function SectionHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="max-w-prose">
      <h2 className="text-headline text-balance sm:text-section">{title}</h2>
      {children && <p className="mt-4 text-copy text-pretty sm:text-lead">{children}</p>}
    </div>
  );
}

/** The opening band of every page below the home page. */
export function PageHero({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-surface">
      <div className={cn(CONTAINER, "flex flex-col items-center py-16 text-center sm:py-section")}>
        <h1 className="max-w-3xl text-display text-balance">{title}</h1>
        <div className="mt-5 max-w-prose text-copy text-pretty sm:text-lead">{children}</div>
      </div>
    </div>
  );
}
