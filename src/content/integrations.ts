export const INTEGRATIONS = [
  {
    name: "Figma",
    stage: "First",
    detail:
      "The first integration we are building: paste a file link. What can be read depends on your Figma plan, seat and permissions.",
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
