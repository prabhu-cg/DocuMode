import Link from "next/link";
import { WaitlistForm } from "@/components/marketing/lead-forms";
import { Band, PageHero, SectionHeading } from "@/components/marketing/section";
import { Button } from "@/components/ui/button";
import { PLANS, PRICING_ARE_PROVISIONAL } from "@/content/plans";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/pricing",
  title: "Pricing",
  description:
    "Provisional DocuMode pricing: Free, Pro at £9 a month and Studio at £19 a month. Nothing is charged yet.",
});

const price = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

export default function PricingPage() {
  return (
    <>
      <PageHero title="Provisional pricing">
        <p>
          {PRICING_ARE_PROVISIONAL &&
            "These prices and inclusions are our current thinking, not a commitment. Nothing is on sale and nothing is charged. Most listed features are still being built."}
        </p>
      </PageHero>

      <Band>
        <h2 className="sr-only">Plans</h2>
        <div className="grid gap-10 md:grid-cols-3 md:gap-0">
          {PLANS.map((plan) => (
            <article
              key={plan.id}
              aria-labelledby={`plan-${plan.id}`}
              className="flex flex-col border-t-2 border-border-strong pt-6 md:border-t-0 md:border-l md:border-border md:px-8 md:pt-0 md:first:border-l-0 md:first:pl-0 md:last:pr-0"
            >
              <h3 id={`plan-${plan.id}`} className="font-display text-headline">
                {plan.name}
              </h3>
              <p className="mt-2 text-body md:min-h-12">{plan.audience}</p>
              <p className="mt-4 text-foreground">
                <span className="font-display text-display tabular-nums">
                  {price.format(plan.pricePerMonthGbp)}
                </span>{" "}
                a month
              </p>
              <ul className="mt-6 flex-1">
                {plan.includes.map((item) => (
                  <li key={item} className="border-t py-2 text-body text-foreground">
                    {item}
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="mt-6 self-start">
                <Link href="#waitlist">Join the waitlist</Link>
              </Button>
            </article>
          ))}
        </div>
      </Band>

      <Band tone="desk" id="waitlist" className="flex flex-col items-center text-center">
        <SectionHeading title="Tell us you are interested">
          Joining the waitlist does not commit you to a plan or a price.
        </SectionHeading>
        <div className="mt-8 flex w-full justify-center text-left text-body">
          <WaitlistForm source="pricing" />
        </div>
      </Band>
    </>
  );
}
