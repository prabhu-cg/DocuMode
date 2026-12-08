/** Shared by the browser forms and server validation. Keep this file free of dependencies. */
export const CONTACT_TOPICS = {
  general: "General question",
  "early-access": "Early access",
  pricing: "Pricing",
  integrations: "Integrations",
} as const;

export const WAITLIST_SOURCES = ["home", "pricing", "features", "integrations"] as const;
export type WaitlistSource = (typeof WAITLIST_SOURCES)[number];

/** A field people never see. Anything typed into it came from a script. */
export const HONEYPOT_FIELD = "company_website";
