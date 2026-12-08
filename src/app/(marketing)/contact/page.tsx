import { ContactForm } from "@/components/marketing/lead-forms";
import { Band, PageHero } from "@/components/marketing/section";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact",
  description: "Ask a question about DocuMode, request early access or suggest an integration.",
});

export default function ContactPage() {
  return (
    <>
      <PageHero title="Contact us">
        <p>Questions, early access, or a design tool you need us to support.</p>
      </PageHero>
      <Band>
        <h2 className="sr-only">Send a message</h2>
        <div className="mx-auto max-w-prose text-body">
          <ContactForm />
        </div>
      </Band>
    </>
  );
}
