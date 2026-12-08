import Link from "next/link";
import { redirect } from "next/navigation";
import { DocPreview } from "@/components/marketing/doc-preview";
import { WaitlistForm } from "@/components/marketing/lead-forms";
import { Band, CONTAINER, SectionHeading } from "@/components/marketing/section";
import { Status } from "@/components/marketing/status";
import { TruthLedger } from "@/components/marketing/truth-ledger";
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

const STEPS = [
  ["Import your design system", "Paste a link to the file."],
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
        <div className={cn(CONTAINER, "pt-12 pb-10 sm:pt-16")}>
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12">
            <h1 className="text-section text-balance sm:text-hero">
              Your design system deserves better documentation.
            </h1>
            <div>
              <p className="text-copy text-pretty sm:text-lead">
                DocuMode turns design-system files into structured documentation you can edit and
                publish, and always shows what came from the file and what came from you.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="#waitlist">Get started</Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/features">Explore features</Link>
                </Button>
              </div>
              <p className="mt-4 text-body text-muted-foreground">
                In early development. Workspaces and team access are built but not yet open to the
                public; importing is next.
              </p>
            </div>
          </div>
          <div className="mt-10 text-body">
            <TruthLedger />
          </div>
        </div>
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
        <SectionHeading title="A page your developers can use">
          Variants, a properties table and token references, in a layout that stays consistent from
          one component to the next.
        </SectionHeading>
        <div className="mt-10 text-body">
          <DocPreview />
        </div>
      </Band>

      <Band>
        <SectionHeading title="What DocuMode is being built to do">
          None of these six is available yet. Each is labelled, and the label changes only when the
          feature ships.
        </SectionHeading>
        <ul className="mt-10 border-t">
          {CAPABILITIES.map((item) => (
            <li
              key={item.title}
              className="grid gap-2 border-b py-5 md:grid-cols-[2fr_3fr_auto] md:items-baseline md:gap-8"
            >
              <h3 className="text-lead font-semibold">{item.title}</h3>
              <p>{item.detail}</p>
              <p>
                <Status status={item.status} />
              </p>
            </li>
          ))}
        </ul>
      </Band>

      <Band tone="desk">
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

      <Band id="waitlist">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <SectionHeading title="Join the waitlist">
            Be told when importing is ready to try. No payment, and no account needed yet.
          </SectionHeading>
          <div className="text-body">
            <WaitlistForm source="home" secondary />
          </div>
        </div>
      </Band>
    </>
  );
}
