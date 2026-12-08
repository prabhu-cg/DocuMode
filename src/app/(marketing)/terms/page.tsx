import { LegalPage } from "@/components/marketing/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/terms",
  title: "Terms",
  description: "Draft terms for DocuMode.",
  index: false,
});

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms"
      sections={[
        [
          "Early development",
          "DocuMode is not yet a commercial service. Features may change or be withdrawn.",
        ],
        ["Pricing", "Prices shown on this website are provisional. Nothing is sold or charged."],
        [
          "Your content",
          "Intended position: what you import and write remains yours. This needs legal drafting.",
        ],
        [
          "Still to be confirmed",
          "The contracting party, acceptable use, liability, termination and governing law.",
        ],
      ]}
    />
  );
}
