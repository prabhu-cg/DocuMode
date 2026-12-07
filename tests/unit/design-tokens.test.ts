import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

const css = readFileSync("src/styles/tokens.css", "utf8");

function theme(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const block = css.slice(start, css.indexOf("\n}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]),
  );
}

function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const TEXT_PAIRS = [
  ["ink", "background"],
  ["ink", "surface"],
  ["foreground", "background"],
  ["muted-foreground", "background"],
  ["muted-foreground", "surface"],
  ["muted-foreground", "muted"],
  ["primary-foreground", "primary"],
  ["primary-foreground", "primary-hover"],
  ["primary-text", "background"],
  ["primary-text", "primary-soft"],
  ["success", "success-soft"],
  ["warning", "warning-soft"],
  ["info", "info-soft"],
  ["destructive", "destructive-soft"],
  ["destructive", "background"],
] as const;

describe.each([":root", ".dark {"])("%s theme contrast", (selector) => {
  const colors = theme(selector);

  it.each(TEXT_PAIRS)("%s on %s meets 4.5:1", (fg, bg) => {
    expect(contrast(colors[fg]!, colors[bg]!)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(["input", "ring"])("%s meets 3:1 against the page", (name) => {
    expect(contrast(colors[name]!, colors.background!)).toBeGreaterThanOrEqual(3);
  });
});

describe("token discipline", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter(
    (f) => /\.(tsx?|css)$/.test(f) && f !== join("styles", "tokens.css"),
  );

  it.each(files)("%s uses no literal colours", (file) => {
    const source = readFileSync(join("src", file), "utf8");
    expect(source).not.toMatch(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b(?![\w-])|\b(?:rgb|hsl|oklch)a?\(/i);
    expect(source).not.toMatch(/\b(?:bg|text|border)-(?:white|black)\b/);
  });

  it("keeps a custom type size and a text colour together", () => {
    expect(cn("text-label", "text-ink")).toBe("text-label text-ink");
    expect(cn("text-body", "text-label")).toBe("text-label");
  });
});
