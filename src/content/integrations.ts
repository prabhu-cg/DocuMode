export const INTEGRATIONS = [
  {
    name: "Figma",
    stage: "First",
    detail:
      "The first integration: a Figma plugin reads the file you have open and produces a file you upload. It has no network access, and it reports what the Plugin API could not provide.",
  },
  {
    name: "Generic JSON and design-token standards",
    stage: "Later",
    detail: "Import token files and structured data, whichever tool produced them.",
  },
  { name: "Penpot", stage: "Later", detail: "Import from Penpot files." },
  { name: "FigCraft", stage: "Exploring", detail: "Subject to what can be read reliably." },
  { name: "Paper", stage: "Exploring", detail: "Subject to what can be read reliably." },
  {
    name: "Other design tools",
    stage: "Exploring",
    detail: "Added where it is technically feasible.",
  },
] as const;
