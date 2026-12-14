/**
 * Every capability the website mentions, with whether it exists today.
 * Change a status to "available" only when the feature has shipped.
 */
export type FeatureStatus = "available" | "planned";

export interface Feature {
  title: string;
  detail: string;
  status: FeatureStatus;
}

export const FEATURE_GROUPS: readonly {
  id: string;
  title: string;
  summary: string;
  features: readonly Feature[];
}[] = [
  {
    id: "import",
    title: "Import and extraction",
    summary: "Bring in what your design tool already knows.",
    features: [
      {
        title: "Import with the Figma plugin",
        detail:
          "Run the DocuMode plugin in Figma, then upload the file it writes. Nothing leaves Figma until you upload it.",
        status: "planned",
      },
      {
        title: "Components, variants and tokens",
        detail: "Extract components, their properties and variants, styles and assets.",
        status: "planned",
      },
      {
        title: "Honest gaps",
        detail: "When a source cannot supply something, DocuMode says so instead of filling it in.",
        status: "planned",
      },
    ],
  },
  {
    id: "generation",
    title: "Documentation generation",
    summary: "Start from a structured draft, not a blank page.",
    features: [
      {
        title: "Component pages",
        detail: "A page per component with its variants, properties and token references.",
        status: "planned",
      },
      {
        title: "Token reference",
        detail: "Colour, type, spacing and effect tokens, with their modes and aliases.",
        status: "planned",
      },
      {
        title: "Reusable templates",
        detail: "Give every component page the same shape.",
        status: "planned",
      },
    ],
  },
  {
    id: "editing",
    title: "Editing and customisation",
    summary: "Add the judgement only your team has.",
    features: [
      {
        title: "Edit and reorganise",
        detail: "Write guidance, reorder pages and decide what readers see.",
        status: "planned",
      },
      {
        title: "Your words stay yours",
        detail: "Importing again will not overwrite anything you have edited.",
        status: "planned",
      },
    ],
  },
  {
    id: "management",
    title: "Design-system management",
    summary:
      "Keep systems and people organised. This part is built; public access has not opened yet.",
    features: [
      {
        title: "Workspaces",
        detail: "Separate teams or clients, with data isolated between them.",
        status: "available",
      },
      {
        title: "Roles and invitations",
        detail: "Owners, admins, editors and viewers, invited with a single-use link.",
        status: "available",
      },
      {
        title: "Design-system library",
        detail: "Create, name and describe each design system in a workspace.",
        status: "available",
      },
    ],
  },
  {
    id: "changes",
    title: "Change detection",
    summary: "Know what moved since the last import.",
    features: [
      {
        title: "Compare imports",
        detail: "See what was added, changed or removed.",
        status: "planned",
      },
      {
        title: "Accept or reject",
        detail: "Take the changes you want, one by one.",
        status: "planned",
      },
    ],
  },
  {
    id: "publishing",
    title: "Publishing",
    summary: "Give your team one place to read.",
    features: [
      {
        title: "Documentation websites",
        detail: "Publish a versioned site, public or private.",
        status: "planned",
      },
      {
        title: "Custom domains and white label",
        detail: "Publish under your own or your client's brand.",
        status: "planned",
      },
    ],
  },
  {
    id: "handoff",
    title: "Developer handoff",
    summary: "Give developers data, not screenshots.",
    features: [
      {
        title: "Export documentation",
        detail: "Take your documentation with you.",
        status: "planned",
      },
      {
        title: "Export design-system data",
        detail: "Tokens and component data in developer-ready formats.",
        status: "planned",
      },
    ],
  },
];

/** The six capabilities summarised on the home page. */
export const CAPABILITIES: readonly Feature[] = [
  {
    title: "Smart design-system import",
    detail:
      "Export with the Figma plugin and bring in components, variants, properties and tokens.",
    status: "planned",
  },
  {
    title: "Automatic documentation generation",
    detail: "Start each component page from a structured draft.",
    status: "planned",
  },
  {
    title: "Editable documentation",
    detail: "Add the guidance only your team knows, and keep it through later imports.",
    status: "planned",
  },
  {
    title: "Component and token references",
    detail: "Variants, properties tables and token values that point at each other.",
    status: "planned",
  },
  {
    title: "Change detection",
    detail: "See what moved since the last import, then accept or reject it.",
    status: "planned",
  },
  {
    title: "Publishing and exporting",
    detail: "A documentation website for readers and data for developers.",
    status: "planned",
  },
];
