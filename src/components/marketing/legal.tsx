import { PageHero } from "./section";
import { CONTAINER } from "./section";
import { cn } from "@/lib/utils";

/** Placeholder legal pages: honest about being drafts, and not indexed. */
export function LegalPage({
  title,
  sections,
}: {
  title: string;
  sections: readonly (readonly [string, string])[];
}) {
  return (
    <>
      <PageHero title={title}>
        <p>
          Placeholder. This is a draft description, not a reviewed legal document, and it will be
          replaced before DocuMode opens to the public.
        </p>
      </PageHero>
      <div className="border-t">
        <div className={cn(CONTAINER, "py-16")}>
          <div className="max-w-prose">
            {sections.map(([heading, text]) => (
              <section key={heading} className="mb-8">
                <h2 className="font-sans text-lead font-semibold">{heading}</h2>
                <p className="mt-2">{text}</p>
              </section>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
