import Link from "next/link";
import { WaitlistForm } from "@/components/marketing/lead-forms";
import { Band, PageHero, SectionHeading } from "@/components/marketing/section";
import { Status } from "@/components/marketing/status";
import { FEATURE_GROUPS } from "@/content/features";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/features",
  title: "Features",
  description:
    "What DocuMode does today and what is planned: import, generation, editing, change detection, publishing and developer handoff.",
});

export default function FeaturesPage() {
  return (
    <>
      <PageHero title="Features, with what is ready marked">
        <p>
          Managing workspaces, people and design systems is built, though public access has not
          opened yet. Everything else is planned and says so.
        </p>
        <nav aria-label="Feature areas" className="mt-6">
          <ul className="flex flex-wrap justify-center gap-2 text-body">
            {FEATURE_GROUPS.map((group) => (
              <li key={group.id}>
                <Link
                  href={`#${group.id}`}
                  className="focus-ring block rounded-pill border border-border-strong bg-background px-4 py-2 text-foreground hover:bg-muted"
                >
                  {group.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageHero>

      {FEATURE_GROUPS.map((group) => (
        <Band key={group.id} id={group.id} className="py-12 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-[2fr_3fr] lg:gap-12">
            <div>
              <h2 className="text-headline">{group.title}</h2>
              <p className="mt-3">{group.summary}</p>
            </div>
            <ul>
              {group.features.map((feature) => (
                <li key={feature.title} className="border-t py-5 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-lead font-semibold">{feature.title}</h3>
                    <Status status={feature.status} />
                  </div>
                  <p className="mt-2 max-w-prose">{feature.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </Band>
      ))}

      <Band tone="desk" id="waitlist" className="flex flex-col items-center text-center">
        <SectionHeading title="Hear when more is ready">
          Join the waitlist and we will write when planned features open for testing.
        </SectionHeading>
        <div className="mt-8 flex w-full justify-center text-left text-body">
          <WaitlistForm source="features" />
        </div>
      </Band>
    </>
  );
}
