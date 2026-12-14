import Link from "next/link";
import type { ReactNode } from "react";
import { SectionTabs } from "@/components/section-tabs";
import { Button } from "@/components/ui/button";
import { EXAMPLE_NAME } from "@/modules/example";
import { loadApp } from "../context";

const TABS = [
  { href: "/app/example", label: "Overview", exact: true },
  { href: "/app/example/components", label: "Components" },
  { href: "/app/example/tokens", label: "Tokens" },
  { href: "/app/example/documentation", label: "Documentation" },
  { href: "/app/example/preview", label: "Published site" },
];

/** The sample design system: a read-only tour. Nothing under here writes anything. */
export default async function ExampleLayout({ children }: { children: ReactNode }) {
  await loadApp("/app/example");
  return (
    <div>
      <p
        role="note"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-card border bg-info-soft p-4 text-info"
      >
        <span className="min-w-0">
          <strong className="font-semibold">Read-only sample.</strong> This is an invented design
          system for learning your way around. Nothing here can be changed, and nothing you do is
          saved.
        </span>
        <Button asChild variant="outline" size="sm">
          <Link href="/app/design-systems/new">Start your own</Link>
        </Button>
      </p>
      <h1 className="mb-6 text-headline break-words">{EXAMPLE_NAME}</h1>
      <SectionTabs label="Example design system" items={TABS} />
      {children}
    </div>
  );
}
