import Link from "next/link";
import { Band, PageHero, SectionHeading } from "@/components/marketing/section";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/about",
  title: "About",
  description:
    "Why DocuMode exists: design-system documentation that stays accurate, readable and honest about where it came from.",
});

const PRINCIPLES = [
  ["Say what is real", "A planned feature is called planned. A missing fact is called missing."],
  ["Writing belongs to people", "Importing is designed never to overwrite what you wrote."],
  ["No favoured tool", "Figma comes first, but nothing in the model depends on it."],
  ["Readers matter most", "Documentation succeeds when someone new can act on it."],
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHero title="Documentation people can trust">
        <p>
          A design system only helps if people can find out how to use it. DocuMode is being built
          for designers, design-system teams and consultants who carry that job, often alongside
          everything else.
        </p>
      </PageHero>

      <Band>
        <SectionHeading title="How we intend to work" />
        <ul className="mt-10 grid gap-x-12 md:grid-cols-2">
          {PRINCIPLES.map(([title, detail]) => (
            <li key={title} className="border-t py-6">
              <h3 className="font-display text-headline">{title}</h3>
              <p className="mt-2">{detail}</p>
            </li>
          ))}
        </ul>
      </Band>

      <Band tone="desk" className="flex flex-col items-center text-center">
        <SectionHeading title="Where it is now">
          DocuMode is early and not yet open to the public. The features page shows what is built,
          and we would like to hear how you document your system today.
        </SectionHeading>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/contact">Tell us how you work</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/features">See what is built</Link>
          </Button>
        </div>
      </Band>
    </>
  );
}
