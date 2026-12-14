import type { Metadata } from "next";
import Link from "next/link";
import { Stat } from "@/components/status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { exampleDesignData, exampleSnapshot } from "@/modules/example";
import { loadApp } from "../context";

export const metadata: Metadata = { title: "Example design system" };

const TOUR = [
  {
    href: "/app/example/components",
    title: "Look at a component",
    notice:
      "Open Button. It lists its properties, its variants and the tokens it uses, all read from the file. Its description is missing in the file, and the page says so instead of inventing one.",
  },
  {
    href: "/app/example/tokens",
    title: "Look at the tokens",
    notice:
      "Every colour has a Light and a Dark value. Spacing and radius carry the names developers use in code, where the file recorded them.",
  },
  {
    href: "/app/example/documentation",
    title: "Read the documentation",
    notice:
      "Pages were generated from those facts. Each block is marked as extracted from the file, suggested for your team to write, or written by a person.",
  },
  {
    href: "/app/example/preview",
    title: "See the published site",
    notice:
      "What a reader gets. Suggestions nobody has answered stay off it. Try the three templates, then download Markdown or JSON.",
  },
] as const;

const OWN = [
  "Create a design system.",
  "In Figma, run the DocuMode plugin and download the file it writes.",
  "Upload it, read what was found, and confirm. Nothing changes until you do.",
  "Generate the documentation, write the parts only your team knows, and publish.",
];

export default async function ExampleOverviewPage() {
  await loadApp("/app/example");
  const data = exampleDesignData();
  const full = exampleSnapshot("full");
  const blocks = full.pages.flatMap((p) => p.blocks);
  const toWrite = blocks.filter((b) => b.basis === "suggested" && !b.edited).length;

  return (
    <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex min-w-0 flex-col gap-10">
        <section aria-labelledby="what">
          <h2 id="what" className="font-sans text-title">
            What you are looking at
          </h2>
          <p className="mt-2 max-w-prose text-muted-foreground">
            A small design system with six components and eighteen tokens, written for this tour. It
            is not a real company or a real Figma file. It went through the same steps yours will:
            it was read from an export, checked, turned into pages, and a few lines were added by
            hand.
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Components" value={data.components.length} />
            <Stat label="Design tokens" value={data.tokens.length} />
            <Stat label="Documentation pages" value={full.pages.length} />
            <Stat
              label="Prompts for your team"
              value={toWrite}
              hint="blocks nobody has written yet"
            />
          </div>
        </section>

        <section aria-labelledby="tour">
          <h2 id="tour" className="font-sans text-title">
            A short tour
          </h2>
          <ol className="mt-3 rounded-card border bg-card">
            {TOUR.map((step, index) => (
              <li key={step.href} className="flex gap-4 border-t p-5 first:border-t-0">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-pill border bg-primary-soft text-label text-primary-text"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h3 className="font-sans text-title">
                    <Link
                      href={step.href}
                      className="focus-ring rounded-sm underline-offset-4 hover:underline"
                    >
                      {step.title}
                    </Link>
                  </h3>
                  <p className="mt-1 max-w-prose text-muted-foreground">{step.notice}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <Card className="items-start xl:sticky xl:top-20">
        <h2 className="font-sans text-title">Now do it with your own file</h2>
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 marker:text-primary-text">
          {OWN.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/app/design-systems/new">Create your design system</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/app">Back to the dashboard</Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
