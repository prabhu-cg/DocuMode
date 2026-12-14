import { slugify } from "@/lib/slug";
import type { DesignComponent, DesignData, DesignToken } from "@/modules/design-systems";
import type { DocBlock } from "@/modules/editing";

/**
 * Turns imported data into suggested documentation. Pure and deterministic: the same data gives
 * the same plan, so regenerating after an unchanged import changes nothing.
 *
 * Two kinds of block, never mixed up:
 *   extracted  states what the file says (counts, names, sizes, options). Derived, not invented.
 *   suggested  structure and prompts for a person to fill in. A suggestion is never a claim about
 *              the design system: nothing here asserts usage rules, behaviour or accessibility.
 */
export interface PlannedBlock {
  key: string;
  basis: "extracted" | "suggested";
  block: DocBlock;
}

export interface PlannedPage {
  slug: string;
  title: string;
  parentSlug: string | null;
  position: number;
  componentId: string | null;
  blocks: PlannedBlock[];
}

export interface PlanContext {
  /** component id → slug of the page it already has, so pages keep their address. */
  slugByComponent: ReadonlyMap<string, string>;
  /** Slugs held by pages that are not generated for a component (including manual pages). */
  takenSlugs: ReadonlySet<string>;
}

const para = (
  key: string,
  text: string,
  basis: PlannedBlock["basis"] = "extracted",
): PlannedBlock => ({
  key,
  basis,
  block: { type: "paragraph", content: { text } },
});
const heading = (
  key: string,
  text: string,
  basis: PlannedBlock["basis"] = "extracted",
): PlannedBlock => ({
  key,
  basis,
  block: { type: "heading", content: { level: 2, text } },
});
const suggest = (key: string, text: string, title?: string): PlannedBlock => ({
  key,
  basis: "suggested",
  block: { type: "callout", content: { tone: "suggestion", ...(title ? { title } : {}), text } },
});
const fact = (key: string, text: string): PlannedBlock => ({
  key,
  basis: "extracted",
  block: { type: "callout", content: { tone: "info", text } },
});

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const number = (n: number) => String(Math.round(n * 100) / 100);
const size = (s: { width: number; height: number }) =>
  `${number(s.width)} × ${number(s.height)} px`;
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : null);
const list = (items: string[]) => items.join(", ");

const FOUNDATIONS: { type: string; slug: string; title: string; noun: string }[] = [
  { type: "color", slug: "foundations-colour", title: "Colour", noun: "colour" },
  { type: "typography", slug: "foundations-typography", title: "Typography", noun: "typography" },
  { type: "spacing", slug: "foundations-spacing", title: "Spacing", noun: "spacing" },
  { type: "dimension", slug: "foundations-dimensions", title: "Dimensions", noun: "dimension" },
  { type: "effect", slug: "foundations-effects", title: "Effects", noun: "effect" },
];

function foundationPages(tokens: DesignToken[]): PlannedPage[] {
  const pages: PlannedPage[] = [];
  const groups = new Set(tokens.map((t) => t.groupPath.join("/")));
  const intro =
    tokens.length === 0
      ? [
          fact(
            "intro",
            "No variables or styles were found in the imported files, so there are no foundations to document yet.",
          ),
        ]
      : [
          para(
            "intro",
            `${plural(tokens.length, "design token")} in ${plural(groups.size, "group")} were imported. The pages below list them as the file defines them.`,
          ),
          suggest(
            "approach-prompt",
            "Explain how your foundations are meant to be used together: naming, layering, and how themes or modes are applied.",
            "Your approach",
          ),
        ];
  pages.push({
    slug: "foundations",
    title: "Foundations",
    parentSlug: null,
    position: 2,
    componentId: null,
    blocks: intro,
  });

  let position = 1;
  for (const { type, slug, title, noun } of FOUNDATIONS) {
    const own = tokens.filter((t) => t.type === type);
    if (own.length === 0) continue;
    const modes = new Set(own.flatMap((t) => t.values.map((v) => v.mode)));
    pages.push({
      slug,
      title,
      parentSlug: "foundations",
      position: position++,
      componentId: null,
      blocks: [
        para(
          "intro",
          `${plural(own.length, `${noun} token`)}${modes.size > 1 ? `, with values for ${list([...modes])}` : ""}.`,
        ),
        {
          key: "tokens",
          basis: "extracted",
          block: { type: "token-reference", content: { mode: "type", tokenType: type as never } },
        },
        suggest(
          "guidance-prompt",
          `Explain when to use each ${noun} token. DocuMode has not evaluated these values for contrast, legibility or any other quality.`,
          "Usage",
        ),
      ],
    });
  }
  if (tokens.length > 0) {
    pages.push({
      slug: "foundations-tokens",
      title: "Design tokens",
      parentSlug: "foundations",
      position: position++,
      componentId: null,
      blocks: [
        para(
          "intro",
          "Every token read from the file, with its values and, where the file records one, how developers refer to it in code.",
        ),
        {
          key: "tokens",
          basis: "extracted",
          block: { type: "token-reference", content: { mode: "all" } },
        },
      ],
    });
  }
  return pages;
}

function variantProperties(component: DesignComponent) {
  return component.properties.filter(
    (p) => p.type === "variant" && p.options && p.options.length > 0,
  );
}

function componentBlocks(
  component: DesignComponent,
  byId: Map<string, DesignComponent>,
): PlannedBlock[] {
  const blocks: PlannedBlock[] = [];
  if (component.removed) {
    blocks.push(
      fact(
        "removed",
        "This component is no longer in the source file. Its documentation is kept until you delete it.",
      ),
    );
  }
  if (component.description) blocks.push(para("summary", component.description));
  else {
    blocks.push(
      suggest(
        "summary-prompt",
        "The source file has no description for this component. Write one here: what it is and what it is for.",
      ),
    );
  }

  if (component.previewAssetId) {
    blocks.push(heading("h-preview", "Preview"));
    blocks.push({
      key: "preview",
      basis: "extracted",
      block: { type: "component-preview", content: { componentId: component.id } },
    });
  }

  const variantProps = variantProperties(component);
  if (variantProps.length > 0 || component.variants.length > 0) {
    blocks.push(heading("h-variants", "Variants"));
    const lines = variantProps.map((p) => `${p.name}: ${list(p.options ?? [])}`);
    blocks.push(
      para(
        "variants",
        [
          component.variants.length > 0
            ? `${plural(component.variants.length, "variant")} in the source file.`
            : null,
          lines.length > 0 ? `Variant properties — ${lines.join("; ")}.` : null,
        ]
          .filter(Boolean)
          .join(" "),
      ),
    );
  }

  if (component.properties.length > 0) {
    blocks.push(heading("h-properties", "Properties"));
    blocks.push({
      key: "properties",
      basis: "extracted",
      block: { type: "properties-table", content: { componentId: component.id } },
    });
  }

  const stateProp = variantProps.find((p) => /^(states?|status|interaction)$/i.test(p.name.trim()));
  if (stateProp) {
    blocks.push(heading("h-states", "States"));
    blocks.push(
      para(
        "states",
        `The source file defines these values for the “${stateProp.name}” property: ${list(stateProp.options ?? [])}.`,
      ),
    );
  }

  if (component.size || component.variants.some((v) => v.size)) {
    blocks.push(heading("h-dimensions", "Dimensions"));
    const sized = component.variants.flatMap((v) => (v.size ? [`${v.name}: ${size(v.size)}`] : []));
    const parts = [
      component.size
        ? `${component.kind === "component-set" ? "Default variant" : "Size"}: ${size(component.size)}.`
        : null,
    ];
    if (sized.length > 0)
      parts.push(
        `By variant — ${sized.slice(0, 12).join("; ")}${sized.length > 12 ? `; and ${sized.length - 12} more` : ""}.`,
      );
    blocks.push(para("dimensions", parts.filter(Boolean).join(" ")));
  }

  if (component.tokenIds.length > 0) {
    blocks.push(heading("h-tokens", "Design tokens used"));
    blocks.push({
      key: "tokens",
      basis: "extracted",
      block: {
        type: "token-reference",
        content: { mode: "ids", tokenIds: component.tokenIds.slice(0, 500) },
      },
    });
  }

  const inside = component.instanceOf.flatMap((id) => (byId.get(id) ? [byId.get(id)!.name] : []));
  if (inside.length > 0) {
    blocks.push(heading("h-composition", "Built from"));
    blocks.push(para("composition", `This component contains: ${list(inside)}.`));
  }

  blocks.push(heading("h-usage", "Usage guidance", "suggested"));
  blocks.push(
    suggest(
      "usage-prompt",
      "Describe when to use this component, when not to, and what to use instead.",
    ),
  );
  blocks.push(heading("h-accessibility", "Accessibility", "suggested"));
  blocks.push(
    suggest(
      "accessibility-prompt",
      "Document keyboard behaviour, labels and contrast requirements. DocuMode has not checked this component for accessibility and makes no claim about it.",
    ),
  );

  blocks.push(
    heading(
      "h-developer",
      "Developer notes",
      component.links.length > 0 ? "extracted" : "suggested",
    ),
  );
  component.links.slice(0, 20).forEach((url, index) => {
    blocks.push({
      key: `link-${index}`,
      basis: "extracted",
      block: {
        type: "link",
        content: { url, label: "Documentation link from the Figma component" },
      },
    });
  });
  blocks.push(suggest("developer-prompt", "Add import paths, props and code examples."));
  return blocks;
}

export function planDocumentation(data: DesignData, context: PlanContext): PlannedPage[] {
  const byId = new Map(data.components.map((c) => [c.id, c]));
  const active = data.components.filter((c) => !c.removed);
  const sets = active.filter((c) => c.kind === "component-set").length;
  const pages: PlannedPage[] = [];

  // Overview
  const sourceLines = data.sources.map((s) =>
    s.capturedAt ? `“${s.name}” — imported ${day(s.capturedAt)}` : `“${s.name}”`,
  );
  pages.push({
    slug: "overview",
    title: "Overview",
    parentSlug: null,
    position: 1,
    componentId: null,
    blocks: [
      para(
        "intro",
        data.sources.length === 0
          ? `${data.designSystem.name} has no imported source yet.`
          : `${data.designSystem.name} is documented from ${plural(data.sources.length, "Figma file")}. It has ${plural(active.length, "component")}${sets > 0 ? ` (${plural(sets, "component set")})` : ""} and ${plural(data.tokens.length, "design token")}.`,
      ),
      ...(data.designSystem.description
        ? [para("description", data.designSystem.description)]
        : []),
      heading("h-purpose", "Purpose", "suggested"),
      suggest(
        "purpose-prompt",
        "Describe who this design system is for and what it helps them do. DocuMode cannot work this out from a design file.",
      ),
      heading("h-version", "Version"),
      ...(sourceLines.length > 0
        ? [para("version", `Source files: ${sourceLines.join("; ")}.`)]
        : []),
      suggest(
        "version-prompt",
        "Add a version number and a link to your changelog. Figma does not expose a file version to the plugin, so none is recorded.",
      ),
      suggest(
        "about-prompt",
        "Blocks marked “Extracted” were read from your Figma file. Blocks marked “Suggested” are prompts for you to write: they stay out of the published site and exports until you edit them.",
        "How this page was made",
      ),
    ],
  });

  pages.push(...foundationPages(data.tokens));

  // Components
  pages.push({
    slug: "components",
    title: "Components",
    parentSlug: null,
    position: 3,
    componentId: null,
    blocks:
      active.length === 0
        ? [fact("intro", "No components were found in the imported files.")]
        : [
            para(
              "intro",
              `${plural(active.length, "component")}${sets > 0 ? `, ${plural(sets, "of them component set")}` : ""}, read from the source file.`,
            ),
            suggest(
              "overview-prompt",
              "Explain how components are organised and how to choose between them.",
            ),
          ],
  });
  const allocated = new Set(context.takenSlugs);
  for (const slug of context.slugByComponent.values()) allocated.add(slug);
  let componentPosition = 1;
  for (const component of data.components) {
    // A removed component keeps an existing page, but never gets a new one.
    let slug = context.slugByComponent.get(component.id);
    if (!slug) {
      if (component.removed) continue;
      const base = `components-${slugify(component.name, "component")}`.slice(0, 70);
      slug = base;
      for (let n = 2; allocated.has(slug); n++) slug = `${base}-${n}`;
      allocated.add(slug);
    }
    pages.push({
      slug,
      title: component.name.slice(0, 200),
      parentSlug: "components",
      position: componentPosition++,
      componentId: component.id,
      blocks: componentBlocks(component, byId),
    });
  }

  // Patterns: only what the file shows (components that contain other components).
  const compositions = active.filter((c) => c.instanceOf.some((id) => byId.has(id)));
  pages.push({
    slug: "patterns",
    title: "Patterns",
    parentSlug: null,
    position: 4,
    componentId: null,
    blocks: [
      suggest(
        "patterns-prompt",
        "Document reusable interface patterns: which components belong together, and the task each combination solves.",
      ),
    ],
  });
  pages.push({
    slug: "patterns-compositions",
    title: "Component combinations",
    parentSlug: "patterns",
    position: 1,
    componentId: null,
    blocks:
      compositions.length === 0
        ? [
            fact(
              "none",
              "No component was found to contain another, so no combinations could be read from the file.",
            ),
          ]
        : [
            para("intro", "Components that the source file builds out of other components:"),
            ...compositions
              .slice(0, 40)
              .map((c) =>
                para(
                  `comp-${c.id}`,
                  `${c.name} contains ${list(c.instanceOf.flatMap((id) => (byId.get(id) ? [byId.get(id)!.name] : [])))}.`,
                ),
              ),
          ],
  });

  // Guidelines: structure only. Rules have to come from people.
  pages.push({
    slug: "guidelines",
    title: "Guidelines",
    parentSlug: null,
    position: 5,
    componentId: null,
    blocks: [
      suggest(
        "guidelines-prompt",
        "Guidelines are written by your team. DocuMode provides the structure but does not invent rules.",
      ),
    ],
  });
  pages.push(
    {
      slug: "guidelines-principles",
      title: "Design principles",
      parentSlug: "guidelines",
      position: 1,
      componentId: null,
      blocks: [
        suggest(
          "principles-prompt",
          "State the principles that guide design decisions, each with a sentence on what it means in practice.",
        ),
      ],
    },
    {
      slug: "guidelines-usage",
      title: "Usage recommendations",
      parentSlug: "guidelines",
      position: 2,
      componentId: null,
      blocks: [
        suggest(
          "usage-prompt",
          "Give recommendations for applying the system: layout, content, theming, and when to break the rules.",
        ),
      ],
    },
    {
      slug: "guidelines-do-dont",
      title: "Do and don’t",
      parentSlug: "guidelines",
      position: 3,
      componentId: null,
      blocks: [
        {
          key: "dodont",
          basis: "suggested",
          block: {
            type: "do-dont",
            content: { doText: "Describe a correct use.", dontText: "Describe an incorrect use." },
          },
        },
      ],
    },
  );

  // Resources: the links the file itself holds.
  const links = [...new Set(active.flatMap((c) => c.links))].slice(0, 30);
  pages.push({
    slug: "resources",
    title: "Resources",
    parentSlug: null,
    position: 6,
    componentId: null,
    blocks: [
      ...(data.sources.length > 0
        ? [para("sources", `Source files: ${data.sources.map((s) => `“${s.name}”`).join(", ")}.`)]
        : []),
      ...links.map((url, index): PlannedBlock => ({
        key: `link-${index}`,
        basis: "extracted",
        block: { type: "link", content: { url, label: "Documentation link from the Figma file" } },
      })),
      suggest(
        "resources-prompt",
        "Add links to your design library, code repository, component playground and support channel.",
      ),
    ],
  });

  return pages;
}
