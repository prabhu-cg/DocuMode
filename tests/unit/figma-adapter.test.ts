import { describe, expect, it } from "vitest";
import { DesignSystemDocument } from "@/modules/canonical";
import {
  figmaPluginAdapter,
  normalisePackage,
  parseFigmaPackage,
  readPackageFiles,
  sourceKeyOf,
} from "@/modules/integrations";
import { figmaPackage } from "../support/figma-package";

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

describe("Figma export package", () => {
  it("normalises into a valid canonical document", () => {
    const doc = normalisePackage(figmaPackage());
    expect(DesignSystemDocument.safeParse(doc).error?.issues ?? []).toEqual([]);
    expect(doc.components.map((c) => c.name)).toEqual(["Button", "Icon"]);
    expect(doc.pages.map((p) => p.name)).toEqual(["Foundations", "Actions"]);
  });

  it("keeps provenance and the original ids", () => {
    const doc = normalisePackage(figmaPackage());
    expect(doc.components[0]!.provenance.externalId).toBe("1:10");
    expect(doc.tokens.map((t) => t.provenance.externalId)).toContain("S:text-body");
    expect(doc.source.externalId).toBe("dm-file-1");
  });

  it("classifies number variables by scope and never guesses otherwise", () => {
    const doc = normalisePackage(figmaPackage());
    expect(doc.tokens.find((t) => t.id === "VariableID:1:3")!.type).toBe("spacing");
    expect(doc.warnings.map((w) => w.code)).toContain("number-variables-classified-by-scope");
  });

  it("gives an alias the type of its target", () => {
    const doc = normalisePackage(figmaPackage());
    expect(doc.tokens.find((t) => t.id === "VariableID:1:2")!.type).toBe("color");
  });

  it("marks facts the file does not hold as unavailable, not empty", () => {
    const doc = normalisePackage(figmaPackage());
    const icon = doc.components[1]!;
    expect(icon.description.status).toBe("unavailable");
    const body = doc.tokens.find((t) => t.id === "S:text-body")!;
    if (body.type !== "typography") throw new Error("expected typography");
    const value = body.values[0]!.value;
    if (value.kind !== "literal") throw new Error("expected a literal");
    expect(value.value.lineHeight.status).toBe("unavailable");
  });

  it("reports references to things outside the file instead of dropping them silently", () => {
    const codes = normalisePackage(figmaPackage()).warnings.map((w) => w.code);
    expect(codes).toContain("references-outside-file");
    expect(codes).toContain("unsupported-property");
  });

  it("links components to the tokens, components and previews they use", () => {
    const { relationships } = normalisePackage(figmaPackage());
    expect(relationships).toContainEqual({
      type: "uses-token",
      fromId: "1:10",
      toId: "S:text-body",
    });
    expect(relationships).toContainEqual({ type: "instance-of", fromId: "1:10", toId: "1:20" });
    expect(relationships).toContainEqual({
      type: "uses-asset",
      fromId: "1:10",
      toId: "asset:preview-1-10",
    });
  });

  it("keeps a token it cannot express, with a warning", () => {
    const pkg = figmaPackage();
    pkg.tokens[1]!.values = [
      { mode: "Light", value: { kind: "alias", tokenId: "VariableID:missing" } },
    ];
    const doc = normalisePackage(pkg);
    expect(doc.tokens.find((t) => t.id === "VariableID:1:2")!.type).toBe("unsupported");
    expect(doc.warnings.some((w) => w.code === "token-kept-unsupported")).toBe(true);
    expect(DesignSystemDocument.safeParse(doc).success).toBe(true);
  });

  it("survives alias cycles", () => {
    const pkg = figmaPackage();
    pkg.tokens[0]!.values = [
      { mode: "Light", value: { kind: "alias", tokenId: "VariableID:1:2" } },
    ];
    expect(DesignSystemDocument.safeParse(normalisePackage(pkg)).success).toBe(true);
  });

  it("refuses a preview that is not a PNG", () => {
    const pkg = figmaPackage();
    pkg.files["preview-1-10"]!.data = Buffer.from("<svg onload=alert(1)>").toString("base64");
    expect(readPackageFiles(pkg).problems).toHaveLength(1);
    const doc = normalisePackage(pkg);
    expect(doc.assets).toEqual([]);
    expect(doc.components[0]!.previewAssetId).toBeNull();
    expect(doc.warnings.map((w) => w.code)).toContain("preview-rejected");
  });

  it("identifies a file by key, then stored id, then name", () => {
    const pkg = figmaPackage();
    expect(sourceKeyOf(pkg)).toBe("dm-file-1");
    pkg.source.fileKey = "abc";
    expect(sourceKeyOf(pkg)).toBe("abc");
    pkg.source.fileKey = null;
    pkg.source.documodeFileId = null;
    expect(sourceKeyOf(pkg)).toBe("name:Acme design system");
  });

  it("has an adapter that refuses to capture", async () => {
    expect(() =>
      figmaPluginAdapter.capture({ sourceKey: "x", fileName: "y" }, {} as never),
    ).toThrow();
    const doc = await figmaPluginAdapter.normalise({
      externalId: "x",
      capturedAt: "",
      contentType: "application/json",
      bytes: bytes(figmaPackage()),
    });
    expect(doc.components).toHaveLength(2);
  });
});

describe("parsing an uploaded package", () => {
  const message = (input: Uint8Array) => {
    try {
      parseFigmaPackage(input);
    } catch (error) {
      return (error as Error).message;
    }
    return "";
  };

  it("accepts a valid package", () => {
    expect(parseFigmaPackage(bytes(figmaPackage())).source.fileName).toBe("Acme design system");
  });

  it("explains text that is not JSON", () => {
    expect(message(new TextEncoder().encode("not json"))).toMatch(/not valid JSON/);
  });

  it("explains JSON that is not a DocuMode export", () => {
    expect(message(bytes({ hello: 1 }))).toMatch(/not a DocuMode Figma export/);
  });

  it("explains a different plugin version", () => {
    expect(message(bytes({ ...figmaPackage(), schemaVersion: "9.0.0" }))).toMatch(
      /different version/,
    );
  });

  it("points at the broken fields without echoing their values", () => {
    const pkg = figmaPackage() as unknown as { components: { size: unknown }[] };
    pkg.components[0]!.size = { width: "SECRET", height: 1 };
    const text = message(bytes(pkg));
    expect(text).toContain("components.0.size.width");
    expect(text).not.toContain("SECRET");
  });

  it("rejects unknown keys", () => {
    expect(message(bytes({ ...figmaPackage(), extra: true }))).not.toBe("");
  });

  it("rejects bytes that are not UTF-8", () => {
    expect(message(new Uint8Array([0xff, 0xfe, 0xfd]))).toMatch(/not valid JSON/);
  });
});
