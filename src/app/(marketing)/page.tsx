import Link from "next/link";
import { redirect } from "next/navigation";
import { DocPreview } from "@/components/marketing/doc-preview";
import { WaitlistForm } from "@/components/marketing/lead-forms";
import { Band, CONTAINER, SectionHeading } from "@/components/marketing/section";
import { Status } from "@/components/marketing/status";
import { Faq } from "@/components/marketing/faq";
import { LinkImportPreview, ReviewPreview, TeamPreview } from "@/components/marketing/previews";
import { Story } from "@/components/marketing/story";
import motion from "@/components/marketing/story.module.css";
import { Button } from "@/components/ui/button";
import { CAPABILITIES } from "@/content/features";
import { SITE } from "@/content/site";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata = pageMetadata({
  path: "/",
  title: "DocuMode: your design system, clearly documented",
  description: SITE.description,
});

const PROBLEMS = [
  {
    problem: "Documentation is written once, then drifts away from the design file.",
    answer: "Each import is kept, so changes can be compared and reviewed.",
  },
  {
    problem: "Every component page is assembled by hand, and each one looks different.",
    answer: "Pages start from the same structure, filled with what the source provides.",
  },
  {
    problem: "Nobody can tell which statements came from the file and which are opinion.",
    answer: "Source data and your writing are stored apart and stay distinguishable.",
  },
  {
    problem: "New designers and developers learn the system by asking around.",
    answer: "One place to read variants, properties, tokens and the reasons behind them.",
  },
];

const CAPABILITY_GROUPS: readonly { title: string; items: readonly string[] }[] = [
  { title: "Bring it in", items: ["Smart design-system import", "Change detection"] },
  {
    title: "Write it up",
    items: [
      "Automatic documentation generation",
      "Editable documentation",
      "Component and token references",
    ],
  },
  { title: "Share it", items: ["Publishing and exporting"] },
];

const SHOWCASE = [
  {
    title: "Start from a link",
    detail:
      "Export your Figma file with the DocuMode plugin. What is read is listed, and so is what could not be.",
    status: "planned",
    Preview: LinkImportPreview,
  },
  {
    title: "Review what changed",
    detail: "Import again and decide on each difference. Nothing moves without you.",
    status: "planned",
    Preview: ReviewPreview,
  },
  {
    title: "Bring your team",
    detail: "Owners, admins, editors and viewers, invited with a single-use link.",
    status: "available",
    Preview: TeamPreview,
  },
] as const;

const STEPS = [
  ["Import your design system", "Export it with the Figma plugin and upload the file."],
  ["Review what was extracted", "Check components, tokens and the gaps."],
  ["Generate documentation", "Get a structured first draft."],
  ["Edit and refine", "Add guidance and reorganise."],
  ["Publish and share", "Give your team and clients a link."],
] as const;

export default async function HomePage({ searchParams }: PageProps<"/">) {
  // If Supabase falls back to the Site URL, the sign-in code lands here.
  const { code } = await searchParams;
  if (typeof code === "string") redirect(`/auth/callback?code=${encodeURIComponent(code)}`);

  return (
    <>
      <div className="bg-surface">
        <div className={cn(CONTAINER, "pt-8 pb-5 text-center sm:pt-10")}>
          <h1 className="mx-auto max-w-5xl text-section text-balance sm:text-hero">
            <span className={cn(motion.rise, "block")}>Your design system</span>{" "}
            <span className={cn(motion.rise, "block text-primary-text")} data-order="1">
              deserves better documentation.
            </span>
          </h1>
          <div className={motion.rise} data-order="2">
            <p className="mx-auto mt-4 max-w-3xl text-copy text-balance sm:text-lead">
              DocuMode turns design-system files into documentation you can edit and publish, and
              always shows what came from the file and what came from you.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg">
                <Link href="#waitlist">Get started</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/features">Explore features</Link>
              </Button>
            </div>
            <p className="mt-3 text-body text-muted-foreground">
              In early development. The app below is working, but not yet open to the public. Join
              the waitlist to be told when it is.
            </p>
          </div>
        </div>
      </div>

      {/* A hard split behind the laptop: desk above, paper below. */}
      <div className="bg-[linear-gradient(var(--surface)_0_9rem,var(--background)_9rem)]">
        <Story />
      </div>

      <Band>
        <SectionHeading title="Manual documentation falls behind">
          The work is real, the upkeep is worse, and readers stop trusting what they find.
        </SectionHeading>
        <div className="mt-10">
          <div aria-hidden="true" className="hidden grid-cols-2 gap-8 border-b pb-3 md:grid">
            <p className="text-label text-muted-foreground">Today</p>
            <p className="text-label text-muted-foreground">What DocuMode is built to do</p>
          </div>
          <ul>
            {PROBLEMS.map((row) => (
              <li key={row.problem} className="grid gap-2 border-b py-5 md:grid-cols-2 md:gap-8">
                <p className="text-muted-foreground">
                  <span className="block text-label md:sr-only">Today</span>
                  {row.problem}
                </p>
                <p className="text-foreground">
                  <span className="block text-label text-primary-text md:sr-only">
                    With DocuMode, as designed
                  </span>
                  {row.answer}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Band>

      <Band tone="desk">
        <SectionHeading title="One source, kept honest">
          How the pieces are meant to fit. Previews use made-up data.
        </SectionHeading>
        <div className="mt-14 flex flex-col gap-16 sm:gap-20">
          {SHOWCASE.map((item, index) => (
            <article key={item.title} className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
              <div className={cn(index % 2 === 1 && "lg:order-2")}>
                <h3 className="font-display text-headline">{item.title}</h3>
                <p className="mt-3 max-w-md">{item.detail}</p>
                <p className="mt-4">
                  <Status status={item.status} />
                </p>
              </div>
              <div aria-hidden="true">
                <item.Preview />
              </div>
            </article>
          ))}
        </div>
      </Band>

      <Band>
        <SectionHeading title="A page your developers can use">
          Variants, a properties table and token references, in a layout that stays consistent from
          one component to the next.
        </SectionHeading>
        <div className="mt-10 text-body">
          <DocPreview />
        </div>
      </Band>

      <Band tone="desk">
        <SectionHeading title="What DocuMode is being built to do">
          None of these six is available yet. Labels change only when something ships.
        </SectionHeading>
        <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-0">
          {CAPABILITY_GROUPS.map((group) => (
            <div
              key={group.title}
              className="border-t-2 border-border-strong pt-5 md:border-l md:border-l-border md:px-7 md:first:border-l-0 md:first:pl-0 md:last:pr-0"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-headline">{group.title}</h3>
                <Status status="planned" />
              </div>
              <ul className="mt-4">
                {CAPABILITIES.filter((item) => group.items.includes(item.title)).map((item) => (
                  <li key={item.title} className="py-3">
                    <p className="font-semibold text-foreground">{item.title}</p>
                    <p className="mt-1 text-body">{item.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Band>

      <Band>
        <SectionHeading title="From file to published page">
          The intended workflow, in order.
        </SectionHeading>
        <ol className="mt-10 grid gap-6 md:grid-cols-5 md:gap-4">
          {STEPS.map(([title, detail], index) => (
            <li key={title} className="border-t-2 border-border-strong pt-4">
              <span className="font-display text-headline text-primary-text">{index + 1}</span>
              <h3 className="mt-2 text-copy font-semibold">{title}</h3>
              <p className="mt-1 text-body">{detail}</p>
            </li>
          ))}
        </ol>
      </Band>

      <Band tone="desk">
        <div className="grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-16">
          <h2 className="text-headline text-balance sm:text-section">
            Questions, answered plainly
          </h2>
          <Faq />
        </div>
      </Band>

      <Band id="waitlist" className="flex flex-col items-center text-center">
        <h2 className="max-w-2xl text-headline text-balance sm:text-section">
          Be first to try the import
        </h2>
        <p className="mt-4 max-w-prose">
          Join the waitlist. No payment, and no account needed yet.
        </p>
        <div className="mt-8 flex w-full justify-center text-left text-body">
          <WaitlistForm source="home" secondary />
        </div>
      </Band>
    </>
  );
}
