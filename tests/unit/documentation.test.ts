import { describe, expect, it } from "vitest";
import {
  assertCanCreateDesignSystem,
  assertCanExport,
  assertCanPublish,
  assertCanUseTemplate,
  assertWithinComponentAllowance,
  entitlementsForPlan,
  PLAN_ENTITLEMENTS,
} from "@/modules/billing";
import { renderExport, exportMarkdown, exportJson } from "@/modules/export";
import { DocBlock, isPublishable, isReplaceableByGeneration } from "@/modules/editing";
import { planDocumentation, type PlannedPage } from "@/modules/generation";
import {
  DocumentationSnapshot,
  formatLiteral,
  resolveTokens,
  type DocumentationSnapshot as Snapshot,
} from "@/modules/publishing";
import type { DesignComponent, DesignData, DesignToken } from "@/modules/design-systems";

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function component(n: number, over: Partial<DesignComponent> = {}): DesignComponent {
  return {
    id: uuid(n),
    sourceId: "s1",
    externalId: `1:${n}`,
    name: `Button ${n}`,
    kind: "component-set",
    description: "Triggers an action.",
    pagePath: ["Actions"],
    size: { width: 120, height: 40 },
    links: ["https://example.com/button"],
    previewAssetId: null,
    removed: false,
    properties: [
      {
        externalId: "State",
        name: "State",
        type: "variant",
        defaultValue: "default",
        options: ["default", "hover"],
      },
    ],
    variants: [
      {
        externalId: "v1",
        name: "State=default",
        propertyValues: { State: "default" },
        size: { width: 120, height: 40 },
      },
    ],
    tokenIds: [],
    instanceOf: [],
    ...over,
  };
}

const token = (n: number, type = "color"): DesignToken => ({
  id: uuid(100 + n),
  sourceId: "s1",
  externalId: `V:${n}`,
  name: `brand-${n}`,
  groupPath: ["Colour"],
  type,
  description: null,
  codeSyntax: null,
  values: [
    { mode: "Light", kind: "literal", value: { colorSpace: "srgb", r: 1, g: 0, b: 0, alpha: 1 } },
  ],
});

function data(over: Partial<DesignData> = {}): DesignData {
  return {
    designSystem: { id: uuid(900), name: "Acme", description: null, template: "minimal" },
    sources: [{ id: "s1", name: "Acme file", capturedAt: "2026-12-14T09:00:00Z" }],
    components: [component(1), component(2, { name: "Card", instanceOf: [uuid(1)] })],
    tokens: [token(1), token(2, "spacing")],
    assets: [],
    ...over,
  };
}

const ctx = { slugByComponent: new Map<string, string>(), takenSlugs: new Set<string>() };
const plan = (d = data(), c = ctx) => planDocumentation(d, c);
const allBlocks = (pages: PlannedPage[]) =>
  pages.flatMap((p) => p.blocks.map((b) => ({ page: p, ...b })));

describe("documentation blocks", () => {
  it("accepts each supported block type", () => {
    const valid: unknown[] = [
      { type: "heading", content: { level: 2, text: "Hi" } },
      { type: "paragraph", content: { text: "Hello" } },
      { type: "image", content: { assetId: uuid(1), alt: "x" } },
      { type: "component-preview", content: { componentId: uuid(1) } },
      { type: "properties-table", content: { componentId: uuid(1) } },
      { type: "code", content: { language: "tsx", code: "<A />" } },
      { type: "token-reference", content: { mode: "all" } },
      { type: "token-reference", content: { mode: "type", tokenType: "color" } },
      { type: "token-reference", content: { mode: "ids", tokenIds: [uuid(1)] } },
      { type: "do-dont", content: { doText: "a", dontText: "b" } },
      { type: "callout", content: { tone: "info", text: "x" } },
      { type: "divider", content: {} },
      { type: "link", content: { url: "https://example.com", label: "Example" } },
    ];
    for (const block of valid)
      expect(DocBlock.safeParse(block).success, JSON.stringify(block)).toBe(true);
  });

  it("has no way to store raw HTML", () => {
    expect(
      DocBlock.safeParse({ type: "html", content: { html: "<script>x</script>" } }).success,
    ).toBe(false);
    expect(
      DocBlock.safeParse({ type: "paragraph", content: { text: "a", html: "<b>" } }).success,
    ).toBe(false);
  });

  it.each([
    "javascript:alert(1)",
    "http://example.com",
    "data:text/html,x",
    "https://user:pw@example.com",
    "//example.com",
    "not a url",
  ])("refuses the link %s", (url) => {
    expect(DocBlock.safeParse({ type: "link", content: { url, label: "x" } }).success).toBe(false);
  });

  it("refuses unknown fields, bad ids and oversize text", () => {
    expect(
      DocBlock.safeParse({ type: "image", content: { assetId: "nope", alt: "" } }).success,
    ).toBe(false);
    expect(DocBlock.safeParse({ type: "heading", content: { level: 1, text: "x" } }).success).toBe(
      false,
    );
    expect(
      DocBlock.safeParse({ type: "paragraph", content: { text: "x".repeat(20_001) } }).success,
    ).toBe(false);
  });

  it("protects edited and manual blocks from regeneration, and hides untouched suggestions", () => {
    expect(isReplaceableByGeneration({ origin: "generated", editedAt: null })).toBe(true);
    expect(isReplaceableByGeneration({ origin: "generated", editedAt: "2026-12-14" })).toBe(false);
    expect(isReplaceableByGeneration({ origin: "manual", editedAt: null })).toBe(false);
    expect(isPublishable({ basis: "suggested", editedAt: null })).toBe(false);
    expect(isPublishable({ basis: "suggested", editedAt: "2026-12-14" })).toBe(true);
    expect(isPublishable({ basis: "extracted", editedAt: null })).toBe(true);
    expect(isPublishable({ basis: "authored", editedAt: null })).toBe(true);
  });
});

describe("documentation generation", () => {
  it("creates every area the brief asks for", () => {
    const slugs = plan().map((p) => p.slug);
    for (const slug of [
      "overview",
      "foundations",
      "components",
      "patterns",
      "guidelines",
      "resources",
    ]) {
      expect(slugs).toContain(slug);
    }
    expect(slugs).toContain("foundations-colour");
    expect(slugs).toContain("foundations-spacing");
    expect(slugs).toContain("foundations-tokens");
    expect(slugs).toContain("components-button-1");
    expect(slugs).toContain("guidelines-do-dont");
  });

  it("produces only valid blocks with unique, well-formed keys", () => {
    for (const page of plan()) {
      const keys = page.blocks.map((b) => b.key);
      expect(new Set(keys).size, page.slug).toBe(keys.length);
      for (const { key, block } of page.blocks) {
        expect(key).toMatch(/^[a-z0-9:_-]{1,120}$/);
        expect(DocBlock.safeParse(block).error?.issues ?? []).toEqual([]);
      }
    }
  });

  it("is deterministic, so regenerating unchanged data changes nothing", () => {
    expect(JSON.stringify(plan())).toBe(JSON.stringify(plan()));
  });

  it("does not invent claims: prompts are suggestions and never assert accessibility or rules", () => {
    const text = JSON.stringify(plan());
    expect(text).not.toMatch(
      /WCAG|compliant|passes|meets AA|keyboard accessible|screen[- ]reader/i,
    );
    for (const { page, basis, block } of allBlocks(plan())) {
      if (page.slug.startsWith("guidelines-")) expect(basis, page.slug).toBe("suggested");
      if (block.type === "callout" && block.content.tone === "suggestion")
        expect(basis).toBe("suggested");
    }
  });

  it("marks usage guidance and accessibility as suggestions the team must write", () => {
    const page = plan().find((p) => p.slug === "components-button-1")!;
    const byKey = new Map(page.blocks.map((b) => [b.key, b]));
    expect(byKey.get("usage-prompt")!.basis).toBe("suggested");
    expect(byKey.get("accessibility-prompt")!.basis).toBe("suggested");
    expect(byKey.get("summary")!.basis).toBe("extracted");
    expect(byKey.get("dimensions")!.basis).toBe("extracted");
  });

  it("states only what the file says about states and variants", () => {
    const page = plan().find((p) => p.slug === "components-button-1")!;
    const states = page.blocks.find((b) => b.key === "states")!;
    expect(states.block).toMatchObject({
      content: { text: expect.stringContaining("default, hover") },
    });
    const bare = plan(
      data({
        components: [component(3, { properties: [], variants: [], size: null, description: null })],
      }),
    );
    const keys = bare.find((p) => p.slug === "components-button-3")!.blocks.map((b) => b.key);
    expect(keys).not.toContain("states");
    expect(keys).not.toContain("dimensions");
    expect(keys).toContain("summary-prompt"); // no description in the file: ask, do not make one up
  });

  it("only documents foundations that exist", () => {
    const slugs = plan(data({ tokens: [] })).map((p) => p.slug);
    expect(slugs).not.toContain("foundations-colour");
    expect(slugs).not.toContain("foundations-tokens");
    expect(slugs).toContain("foundations");
  });

  it("reports combinations only when the file shows one component inside another", () => {
    const combos = plan().find((p) => p.slug === "patterns-compositions")!;
    expect(JSON.stringify(combos.blocks)).toContain("Card contains Button 1");
    const none = plan(data({ components: [component(1)] })).find(
      (p) => p.slug === "patterns-compositions",
    )!;
    expect(none.blocks[0]!.key).toBe("none");
  });

  it("keeps an existing page's address and never gives a removed component a new page", () => {
    const kept = plan(data(), {
      slugByComponent: new Map([[uuid(1), "my-button"]]),
      takenSlugs: new Set(["my-button"]),
    });
    expect(kept.map((p) => p.slug)).toContain("my-button");
    expect(kept.map((p) => p.slug)).not.toContain("components-button-1");
    const removed = plan(data({ components: [component(1, { removed: true })] }));
    expect(removed.some((p) => p.componentId === uuid(1))).toBe(false);
  });

  it("avoids clashing slugs for components with the same name", () => {
    const pages = plan(
      data({ components: [component(1, { name: "Button" }), component(2, { name: "Button" })] }),
    );
    const slugs = pages.filter((p) => p.componentId).map((p) => p.slug);
    expect(new Set(slugs).size).toBe(2);
  });
});

describe("plan entitlements", () => {
  const free = PLAN_ENTITLEMENTS.free;

  it("defines the Free plan from the brief in one place", () => {
    expect(free.maxDesignSystems).toBe(1);
    expect(free.maxComponents).toBeGreaterThan(0);
    expect(free.publicHosting).toBe(true);
    expect(free.documoBranding).toBe(true);
    expect([...free.exportFormats].sort()).toEqual(["json", "markdown"]);
    expect(entitlementsForPlan("something-unknown")).toBe(free);
  });

  it("blocks a second design system", () => {
    expect(() => assertCanCreateDesignSystem(free, 0)).not.toThrow();
    expect(() => assertCanCreateDesignSystem(free, 1)).toThrow(/includes 1 design system/);
  });

  it("allows exactly the component allowance, and no more", () => {
    expect(() => assertWithinComponentAllowance(free, free.maxComponents!)).not.toThrow();
    expect(() => assertWithinComponentAllowance(free, free.maxComponents! + 1)).toThrow(/allows/);
  });

  it("follows the configured limits rather than hard-coded ones", () => {
    const roomy = { ...free, maxComponents: 500, maxDesignSystems: null };
    expect(() => assertWithinComponentAllowance(roomy, 400)).not.toThrow();
    expect(() => assertCanCreateDesignSystem(roomy, 99)).not.toThrow();
    const tight = {
      ...free,
      templates: ["minimal"] as const,
      exportFormats: ["markdown"] as const,
      publicHosting: false,
    };
    expect(() => assertCanUseTemplate(tight, "technical")).toThrow();
    expect(() => assertCanExport(tight, "json")).toThrow();
    expect(() => assertCanPublish(tight)).toThrow();
  });
});

// ── Exports ─────────────────────────────────────────────────────────────

function snapshot(over: Partial<Snapshot> = {}): Snapshot {
  const c = component(1);
  const t = token(1);
  return DocumentationSnapshot.parse({
    version: 1,
    builtAt: "2026-12-14T10:00:00.000Z",
    designSystem: { name: "Acme <DS>", description: "A system." },
    template: "technical",
    branding: true,
    pages: [
      {
        id: "p1",
        slug: "overview",
        title: "Overview",
        parentSlug: null,
        componentId: null,
        blocks: [
          {
            id: "b1",
            basis: "extracted",
            origin: "generated",
            edited: false,
            block: { type: "paragraph", content: { text: "Hello <b>there</b> | pipe" } },
          },
          {
            id: "b2",
            basis: "authored",
            origin: "manual",
            edited: true,
            block: {
              type: "code",
              content: { language: "tsx", code: "const a = `x`;\n```\nnested\n```" },
            },
          },
          {
            id: "b3",
            basis: "extracted",
            origin: "generated",
            edited: false,
            block: { type: "token-reference", content: { mode: "type", tokenType: "color" } },
          },
          {
            id: "b4",
            basis: "authored",
            origin: "manual",
            edited: true,
            block: { type: "link", content: { url: "https://example.com/a(b)", label: "Ex [1]" } },
          },
        ],
      },
      {
        id: "p2",
        slug: "components-button-1",
        title: "Button 1",
        parentSlug: "overview",
        componentId: c.id,
        blocks: [
          {
            id: "b5",
            basis: "extracted",
            origin: "generated",
            edited: false,
            block: { type: "properties-table", content: { componentId: c.id } },
          },
        ],
      },
    ],
    components: {
      [c.id]: {
        id: c.id,
        name: c.name,
        kind: c.kind,
        description: c.description,
        size: c.size,
        links: c.links,
        previewAssetId: null,
        removed: false,
        source: "Acme file",
        externalId: c.externalId,
        properties: c.properties.map((p) => ({
          name: p.name,
          type: p.type,
          defaultValue: p.defaultValue,
          options: p.options,
        })),
        variants: [],
        tokenIds: [],
      },
    },
    tokens: {
      [t.id]: {
        id: t.id,
        name: t.name,
        groupPath: t.groupPath,
        type: t.type,
        description: null,
        codeSyntax: { web: "var(--brand-1)" },
        source: "Acme file",
        externalId: t.externalId,
        values: t.values,
      },
    },
    assets: {},
    sources: [{ name: "Acme file", importedAt: "2026-12-14T09:00:00Z" }],
    hiddenSuggestions: 0,
    ...over,
  });
}

describe("exports", () => {
  it("writes Markdown that keeps the document structure", () => {
    const md = exportMarkdown(snapshot());
    expect(md).toMatch(/^# Acme \\<DS>/);
    expect(md).toContain("## Contents");
    expect(md).toMatch(/\n# Overview\n/);
    expect(md).toMatch(/\n## Button 1\n/); // a child page is one level down
    expect(md).toContain("| Property | Type | Default | Options |");
    expect(md).toContain("| Colour / brand-1 | Colour | #FF0000 | web: var(--brand-1) |");
  });

  it("keeps authored text from becoming markup or breaking tables and code fences", () => {
    const md = exportMarkdown(snapshot());
    expect(md).not.toMatch(/(?<!\\)<b>/);
    expect(md).toContain("Hello \\<b>there\\</b> | pipe");
    expect(md).toContain("````tsx"); // a longer fence than the ``` inside the code
    expect(md).toContain("[Ex 1](https://example.com/a%28b%29)");
  });

  it("records the source of a component in a comment, safely", () => {
    expect(exportMarkdown(snapshot())).toContain(
      "<!-- source: Acme file; id: 1:1; size: 120 × 40 px -->",
    );
  });

  it("writes JSON with block structure, provenance and what each block rests on", () => {
    const json = exportJson(snapshot(), "2026-12-14T11:00:00Z");
    expect(json).toMatchObject({
      format: "documode.documentation",
      version: "1.0.0",
      exportedAt: "2026-12-14T11:00:00Z",
    });
    expect(json.pages[0]!.blocks[0]).toMatchObject({
      type: "paragraph",
      basis: "extracted",
      origin: "generated",
      edited: false,
    });
    expect(json.components[0]!.provenance).toEqual({ source: "Acme file", externalId: "1:1" });
    expect(json.tokens[0]!.codeSyntax).toEqual({ web: "var(--brand-1)" });
    expect(json.pages[1]!.parentSlug).toBe("overview");
  });

  it("names files after the design system", () => {
    expect(renderExport("markdown", snapshot())).toMatchObject({
      filename: "acme-ds.md",
      contentType: expect.stringContaining("markdown"),
    });
    const json = renderExport("json", snapshot());
    expect(JSON.parse(json.body).designSystem.name).toBe("Acme <DS>");
  });
});

describe("published snapshot", () => {
  it("refuses content it cannot validate", () => {
    const bad = JSON.parse(JSON.stringify(snapshot()));
    bad.pages[0].blocks[0].block = { type: "html", content: { html: "<script>" } };
    expect(DocumentationSnapshot.safeParse(bad).success).toBe(false);
    const extra = { ...JSON.parse(JSON.stringify(snapshot())), workspaceId: "leak" };
    expect(DocumentationSnapshot.safeParse(extra).success).toBe(false);
  });

  it("carries no workspace, member or user identifiers", () => {
    const text = JSON.stringify(snapshot());
    expect(text).not.toMatch(/workspace|user_id|email|created_by/i);
  });

  it("resolves token references and formats values", () => {
    const s = snapshot();
    expect(resolveTokens(s.tokens, { mode: "type", tokenType: "color" })).toHaveLength(1);
    expect(resolveTokens(s.tokens, { mode: "type", tokenType: "spacing" })).toHaveLength(0);
    expect(resolveTokens(s.tokens, { mode: "ids", tokenIds: ["missing"] })).toHaveLength(0);
    expect(formatLiteral("color", { r: 1, g: 0.5, b: 0, alpha: 0.5 })).toBe("#FF800080");
    expect(formatLiteral("spacing", { value: 16, unit: "px" })).toBe("16px");
  });
});
