import type { TemplateId } from "@/modules/billing";

/**
 * Three presentations of the same content. They differ in structure (where navigation lives, what
 * surrounds the text) and in typography, never in what the content says.
 */
export interface TemplateStyle {
  label: string;
  tagline: string;
  /** Wrapper around navigation and content. */
  shell: string;
  nav: string;
  navLink: string;
  navLinkActive: string;
  content: string;
  title: string;
  lead: string;
  h2: string;
  h3: string;
  paragraph: string;
  table: string;
  codeBlock: string;
  callout: string;
}

export const TEMPLATES: Record<TemplateId, TemplateStyle> = {
  minimal: {
    label: "Minimal",
    tagline: "One quiet column. Navigation across the top. Nothing competes with the words.",
    shell: "mx-auto flex max-w-3xl flex-col gap-10 px-6 py-10",
    nav: "flex flex-wrap gap-x-5 gap-y-2 border-b pb-4",
    navLink: "focus-ring rounded-sm text-muted-foreground hover:text-foreground",
    navLinkActive: "font-semibold text-foreground",
    content: "flex flex-col gap-5",
    title: "font-sans text-headline text-foreground",
    lead: "text-copy text-foreground",
    h2: "mt-4 font-sans text-lead font-semibold text-foreground",
    h3: "mt-2 font-sans text-title text-foreground",
    paragraph: "text-copy text-ink",
    table: "w-full text-left text-body",
    codeBlock: "rounded-menu border bg-surface p-4 font-mono text-body",
    callout: "rounded-menu border p-4",
  },
  editorial: {
    label: "Editorial",
    tagline: "Large serif headlines, a side rail and generous space. Reads like a publication.",
    shell: "mx-auto grid max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[14rem_minmax(0,1fr)]",
    nav: "flex flex-col gap-1 lg:sticky lg:top-8 lg:self-start",
    navLink:
      "focus-ring rounded-sm py-1 font-display text-lead text-muted-foreground hover:text-foreground",
    navLinkActive: "text-foreground underline decoration-primary decoration-2 underline-offset-8",
    content: "flex max-w-2xl flex-col gap-6",
    title: "font-display text-section text-foreground sm:text-hero",
    lead: "font-display text-lead text-foreground",
    h2: "mt-8 border-t pt-6 font-display text-section text-foreground",
    h3: "mt-4 font-display text-lead text-foreground",
    paragraph: "text-copy leading-8 text-ink",
    table: "w-full text-left text-body",
    codeBlock: "rounded-card bg-surface p-5 font-mono text-body",
    callout: "rounded-card border-l-4 border-primary bg-primary-soft p-5",
  },
  technical: {
    label: "Technical",
    tagline: "A full page tree and an outline of every page. Dense, monospaced where it helps.",
    shell:
      "mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_14rem]",
    nav: "flex flex-col gap-0.5 text-body lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto",
    navLink:
      "focus-ring rounded-sm border-l-2 border-transparent py-1 pl-3 text-muted-foreground hover:text-foreground",
    navLinkActive: "border-primary font-semibold text-foreground",
    content: "flex min-w-0 flex-col gap-4",
    title: "font-mono text-headline font-medium text-foreground",
    lead: "text-body text-foreground",
    h2: "mt-6 border-b pb-1 font-mono text-lead font-medium text-foreground",
    h3: "mt-3 font-mono text-title font-medium text-foreground",
    paragraph: "text-body text-ink",
    table: "w-full text-left font-mono text-label font-normal",
    codeBlock: "rounded-input border bg-muted p-3 font-mono text-label font-normal",
    callout: "rounded-input border bg-surface p-3",
  },
};
