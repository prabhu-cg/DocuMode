import { WaitlistForm } from "@/components/marketing/lead-forms";
import { Band, PageHero, SectionHeading } from "@/components/marketing/section";
import { Badge } from "@/components/ui/badge";
import { INTEGRATIONS } from "@/content/integrations";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/integrations",
  title: "Integrations",
  description:
    "DocuMode's integration roadmap. Figma comes first; JSON, Penpot and others are planned. No integration is available yet.",
});

export default function IntegrationsPage() {
  return (
    <>
      <PageHero title="Built to outlast any one design tool">
        <p>
          No integration is available yet. Figma comes first. This is the order we intend to work
          in, not a promise of dates.
        </p>
      </PageHero>

      <Band>
        <h2 className="sr-only">Integration roadmap</h2>
        <ul>
          {INTEGRATIONS.map((integration) => (
            <li
              key={integration.name}
              className="grid gap-2 border-b py-6 first:pt-0 md:grid-cols-[2fr_3fr_8rem] md:items-baseline md:gap-8"
            >
              <h3 className="font-display text-headline">{integration.name}</h3>
              <p>{integration.detail}</p>
              <p>
                <Badge variant={integration.stage === "First" ? "soft" : "outline"}>
                  {integration.stage === "First" ? "Planned first" : integration.stage}
                </Badge>
              </p>
            </li>
          ))}
        </ul>
      </Band>

      <Band tone="desk">
        <SectionHeading title="Why tool-independent matters">
          Design tools change. DocuMode converts each source into one common model, so your
          documentation does not depend on where it came from.
        </SectionHeading>
        <ul className="mt-8 grid gap-6 md:grid-cols-3">
          {[
            [
              "One model",
              "Components, variants and tokens are described the same way for every source.",
            ],
            ["Gaps stay visible", "If a tool has no such concept, the page says unsupported."],
            ["Provenance kept", "Each item remembers the source it came from."],
          ].map(([title, detail]) => (
            <li key={title} className="border-t border-border-strong pt-4">
              <h3 className="text-copy font-semibold">{title}</h3>
              <p className="mt-1 text-body">{detail}</p>
            </li>
          ))}
        </ul>
      </Band>

      <Band id="waitlist" className="flex flex-col items-center text-center">
        <SectionHeading title="Waiting for a particular tool?">
          Join the waitlist, or tell us which tool on the contact page.
        </SectionHeading>
        <div className="mt-8 flex w-full justify-center text-left text-body">
          <WaitlistForm source="integrations" />
        </div>
      </Band>
    </>
  );
}
