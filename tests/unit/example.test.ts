import { describe, expect, it } from "vitest";
import { z } from "zod";
import { DesignSystemDocument } from "@/modules/canonical";
import { renderExport } from "@/modules/export";
import {
  exampleDesignData,
  examplePreviewUrl,
  exampleSnapshot,
  samplePackage,
  stableUuid,
} from "@/modules/example";
import { FigmaExportPackage, normalisePackage } from "@/modules/integrations";

describe("the example design system", () => {
  it("is a valid export that the real import accepts", () => {
    expect(FigmaExportPackage.safeParse(samplePackage()).error?.issues ?? []).toEqual([]);
    const doc = normalisePackage(samplePackage());
    expect(DesignSystemDocument.safeParse(doc).error?.issues ?? []).toEqual([]);
    expect(doc.warnings.filter((w) => w.severity === "error")).toEqual([]);
  });

  it("gives the same identifiers every time, in a form the block schema accepts", () => {
    expect(stableUuid("a")).toBe(stableUuid("a"));
    expect(stableUuid("a")).not.toBe(stableUuid("b"));
    for (const key of ["a", "component:1:10", "page:overview", "x".repeat(200)]) {
      expect(z.uuid().safeParse(stableUuid(key)).success, key).toBe(true);
    }
    expect(exampleDesignData()).toBe(exampleDesignData());
    expect(exampleSnapshot("full").pages.map((p) => p.id)).toEqual(
      exampleSnapshot("full").pages.map((p) => p.id),
    );
  });

  it("holds what the file said, with its gaps left as gaps", () => {
    const data = exampleDesignData();
    expect(data.components.map((c) => c.name).sort()).toEqual([
      "Avatar",
      "Badge",
      "Button",
      "Card",
      "Input",
      "Toggle",
    ]);
    expect(data.tokens).toHaveLength(18);
    const button = data.components.find((c) => c.name === "Button")!;
    expect(button.variants).toHaveLength(9);
    expect(button.description).toBeNull(); // the file has none: shown as missing, not made up
    expect(button.previewAssetId).not.toBeNull();
    const card = data.components.find((c) => c.name === "Card")!;
    expect(
      card.instanceOf.map((id) => data.components.find((c) => c.id === id)!.name).sort(),
    ).toEqual(["Badge", "Button"]);
    expect(button.tokenIds.length).toBeGreaterThan(0);
    for (const id of button.tokenIds) expect(data.tokens.some((t) => t.id === id)).toBe(true);
  });

  it("resolves aliases and keeps every mode", () => {
    const { tokens } = exampleDesignData();
    const colour = tokens.find(
      (t) => t.name === "primary" || t.name === "brand/primary" || t.type === "color",
    )!;
    expect(colour.values.map((v) => v.mode)).toEqual(["Light", "Dark"]);
    for (const token of tokens) {
      for (const value of token.values) {
        if (value.kind === "alias") expect(tokens.some((t) => t.id === value.tokenId)).toBe(true);
      }
    }
  });

  it("points every preview at an image that exists in the app", () => {
    const data = exampleDesignData();
    expect(data.assets.length).toBe(6);
    for (const asset of data.assets) {
      expect(examplePreviewUrl(asset.id)).toMatch(
        /^\/example\/previews\/(avatar|badge|button|card|input|toggle)\.png$/,
      );
    }
  });
});

describe("the example documentation", () => {
  const full = exampleSnapshot("full");
  const published = exampleSnapshot("published");
  const blocks = (s: typeof full) => s.pages.flatMap((p) => p.blocks);

  it("covers every area, written by the real generator", () => {
    const slugs = full.pages.map((p) => p.slug);
    for (const slug of [
      "overview",
      "foundations",
      "components",
      "patterns",
      "guidelines",
      "resources",
      "components-button",
      "components-card",
      "foundations-colour",
    ]) {
      expect(slugs).toContain(slug);
    }
  });

  it("shows all three kinds of block, and a suggestion that a person has since answered", () => {
    const bases = new Set(blocks(full).map((b) => b.basis));
    expect([...bases].sort()).toEqual(["authored", "extracted", "suggested"]);
    expect(blocks(full).some((b) => b.basis === "suggested" && b.edited)).toBe(true);
    expect(blocks(full).some((b) => b.basis === "suggested" && !b.edited)).toBe(true);
  });

  it("publishes only what a reader should see", () => {
    expect(blocks(published).some((b) => b.basis === "suggested" && !b.edited)).toBe(false);
    expect(published.hiddenSuggestions).toBeGreaterThan(0);
    // The guidelines are all prompts, so that whole section stays off the site.
    expect(published.pages.map((p) => p.slug)).not.toContain("guidelines-principles");
    expect(
      published.pages.every(
        (p) => p.blocks.length > 0 || published.pages.some((c) => c.parentSlug === p.slug),
      ),
    ).toBe(true);
    const text = JSON.stringify(published);
    expect(text).toContain("Use one primary button in a view");
    expect(text).toContain("Use a card for one idea");
  });

  it("holds no account, workspace or personal data", () => {
    expect(JSON.stringify(full)).not.toMatch(/workspace|user_id|@[a-z]+\.[a-z]|created_by/i);
  });

  it("can be exported like any other design system", () => {
    const markdown = renderExport("markdown", published);
    expect(markdown.body).toContain("# Sample design system");
    expect(markdown.body).toContain("| Property | Type | Default | Options |");
    const json = JSON.parse(renderExport("json", published).body);
    expect(json.format).toBe("documode.documentation");
    expect(json.components).toHaveLength(6);
  });

  it("changes with the template only in how it is drawn", () => {
    expect(exampleSnapshot("published", "technical").template).toBe("technical");
    expect(exampleSnapshot("published", "technical").pages.map((p) => p.slug)).toEqual(
      published.pages.map((p) => p.slug),
    );
  });
});
