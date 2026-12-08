export const SITE = {
  name: "DocuMode",
  tagline: "Your design system, clearly documented.",
  description:
    "DocuMode is being built to turn design-system source files into structured, editable and publishable documentation. Join the waitlist for early access.",
} as const;

export const NAVIGATION = [
  { href: "/features", label: "Features" },
  { href: "/integrations", label: "Integrations" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export const FOOTER_LINKS = [
  ...NAVIGATION,
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/sign-in", label: "Sign in" },
] as const;
