import { LegalPage } from "@/components/marketing/legal";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  path: "/privacy",
  title: "Privacy notice",
  description: "Draft privacy notice for DocuMode.",
  index: false,
});

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy notice"
      sections={[
        [
          "What we collect",
          "The email address you give the waitlist; the name, email address, topic and message you send through the contact form; and, if you have an account, your email address and what you create in it.",
        ],
        [
          "Contact notifications",
          "When a contact message arrives we open a public GitHub issue to alert ourselves. It contains only the topic and a reference number, never your name, email address or message.",
        ],
        [
          "Abuse prevention",
          "To limit spam we count requests using a one-way hash of your network address and email address.",
        ],
        [
          "Cookies",
          "Signing in sets the cookies needed to keep you signed in. This website uses no advertising or analytics cookies.",
        ],
        [
          "Where it is held",
          "Data is stored with Supabase and the site is hosted by Vercel, which keeps its own server logs.",
        ],
        [
          "Still to be confirmed",
          "The data controller, legal basis, retention periods, international transfers and how to exercise your rights. Until then, use the contact form to ask for your data to be deleted.",
        ],
      ]}
    />
  );
}
