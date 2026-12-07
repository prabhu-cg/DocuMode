import { describe, expect, it } from "vitest";
import { DesignSystemDocument } from "@/modules/canonical";
import {
  createAdapterRegistry,
  normaliseSnapshot,
  type SourceAdapter,
} from "@/modules/integrations";
import { z } from "zod";
import { fixtureDocument } from "../support/fixtures";

const messages = (input: unknown) =>
  DesignSystemDocument.safeParse(input).error?.issues.map((i) => i.message) ?? [];

describe("canonical model", () => {
  it("accepts a valid document", () => {
    expect(messages(fixtureDocument())).toEqual([]);
  });

  it("rejects an unknown schema version and unknown keys", () => {
    expect(messages({ ...fixtureDocument(), schemaVersion: "9.0.0" })).not.toEqual([]);
    expect(messages({ ...fixtureDocument(), figmaFileKey: "x" })).not.toEqual([]);
  });

  it("does not let an unsupported fact carry a value", () => {
    const doc = fixtureDocument();
    const input = {
      ...doc,
      metadata: { ...doc.metadata, description: { status: "unsupported", value: "made up" } },
    };
    expect(messages(input)).not.toEqual([]);
  });

  it("rejects duplicate ids", () => {
    const doc = fixtureDocument();
    doc.tokens[1]!.id = "t1";
    expect(messages(doc)).toContain("duplicate id: t1");
  });

  it("rejects dangling references", () => {
    const doc = fixtureDocument();
    doc.components[0]!.pageId = "nope";
    doc.relationships.push({ type: "uses-asset", fromId: "c1", toId: "ghost" });
    expect(messages(doc)).toEqual([
      "component c1 is on a missing page",
      "relationship c1 → ghost is dangling",
    ]);
  });

  it("rejects alias cycles", () => {
    const doc = fixtureDocument();
    doc.tokens[0]!.values = [{ mode: "light", value: { kind: "alias", tokenId: "t2" } }];
    expect(messages(doc).some((m) => m.includes("alias cycle"))).toBe(true);
  });

  it("rejects page cycles", () => {
    const doc = fixtureDocument();
    doc.pages[0]!.parentId = "p1";
    expect(messages(doc)).toContain("page p1 is part of a cycle");
  });
});

describe("source adapters", () => {
  const adapter: SourceAdapter = {
    id: "fixture",
    displayName: "Fixture",
    version: "1",
    capabilities: {
      pages: "full",
      components: "full",
      variants: "full",
      properties: "partial",
      tokens: "partial",
      typography: "none",
      effects: "none",
      assets: "none",
    },
    configSchema: z.object({}),
    capture: async () => ({
      externalId: "file-1",
      capturedAt: "2026-12-07T00:00:00Z",
      contentType: "application/json",
      bytes: new TextEncoder().encode(JSON.stringify(fixtureDocument())),
    }),
    normalise: async (snapshot) => JSON.parse(new TextDecoder().decode(snapshot.bytes)),
  };
  const context = {
    signal: AbortSignal.timeout(1000),
    fetchExternal: async () => new Uint8Array(),
  };

  it("runs capture then normalise through the registry", async () => {
    const found = createAdapterRegistry([adapter]).get("fixture");
    const document = await normaliseSnapshot(found, await found.capture({}, context));
    expect(document.components[0]?.name).toBe("Button");
  });

  it("rejects invalid adapter output", async () => {
    const broken: SourceAdapter = { ...adapter, normalise: async () => ({}) as never };
    await expect(
      normaliseSnapshot(broken, await adapter.capture({}, context)),
    ).rejects.toMatchObject({
      code: "validation_failed",
    });
  });

  it("rejects unknown and duplicate adapters", () => {
    expect(() => createAdapterRegistry([adapter]).get("other")).toThrow("Unknown source type");
    expect(() => createAdapterRegistry([adapter, adapter])).toThrow("Duplicate");
  });
});
