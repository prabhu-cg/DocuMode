import { describe, expect, it } from "vitest";
import { isPrivilegedKey } from "@/lib/env/public";
import { AppError, parseInput, toPublicError } from "@/lib/errors";
import { redact } from "@/lib/errors/log";
import { buildContentSecurityPolicy } from "@/lib/security/csp";
import { assertArchiveWithinLimits, UPLOAD_LIMITS } from "@/lib/security/limits";
import { isPublicAddress, parseExternalUrl, safeFetch } from "@/lib/security/safe-url";
import { sanitizeSvg } from "@/lib/security/sanitize-svg";
import { hasAtLeast } from "@/modules/workspaces";
import { z } from "zod";

describe("external URLs", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "0.0.0.0",
    "100.64.0.1",
    "::1",
    "::",
    "fe80::1",
    "fc00::1",
    "::ffff:127.0.0.1",
    "64:ff9b::7f00:1",
    "2002:7f00:1::",
  ])("treats %s as non-public", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });

  it("treats ordinary public addresses as public", () => {
    expect(isPublicAddress("93.184.216.34")).toBe(true);
    expect(isPublicAddress("2606:4700::1111")).toBe(true);
  });

  it.each([
    "http://example.com",
    "file:///etc/passwd",
    "https://user:pw@example.com",
    "https://example.com:8443",
    "https://localhost",
    "https://localhost./",
    "https://db.internal",
    "https://127.0.0.1",
    "https://2130706433",
    "https://[::1]/",
    "https://[::ffff:10.0.0.1]/",
    "not a url",
  ])("rejects %s", (url) => {
    expect(() => parseExternalUrl(url)).toThrow("URL not allowed");
  });

  it("enforces a host allow-list", () => {
    expect(parseExternalUrl("https://api.example.com/x", ["api.example.com"]).pathname).toBe("/x");
    expect(() => parseExternalUrl("https://evil.com", ["api.example.com"])).toThrow();
  });

  it("refuses before connecting when the URL is unsafe", () => {
    expect(() => safeFetch("https://169.254.169.254/latest", { maxBytes: 10 })).toThrow(
      "non-public",
    );
  });
});

describe("SVG sanitising", () => {
  it("keeps drawing content and local references", () => {
    const clean = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><defs><linearGradient id="g"/></defs><path d="M0 0h8" fill="url(#g)"/></svg>',
    );
    expect(clean).toContain('viewBox="0 0 8 8"');
    expect(clean).toContain("linearGradient");
    expect(clean).toContain('fill="url(#g)"');
  });

  it.each([
    "<script>alert(1)</script>",
    '<rect onload="alert(1)"/>',
    '<foreignObject><iframe src="https://evil.test"/></foreignObject>',
    '<a href="javascript:alert(1)"><rect/></a>',
    '<use href="https://evil.test/x.svg#a"/>',
    '<use xlink:href="data:image/svg+xml;base64,AAAA"/>',
    '<image href="https://evil.test/x.png"/>',
    "<style>*{background:url(https://evil.test)}</style>",
    '<rect fill="url(https://evil.test/p)"/>',
    '<rect fill="u\\72l(https://evil.test/p)"/>',
    '<rect style="background:red"/>',
    '<animate attributeName="href" to="javascript:alert(1)"/>',
  ])("neutralises %s", (payload) => {
    const clean = sanitizeSvg(`<svg>${payload}</svg>`);
    expect(clean).not.toMatch(
      /script|onload|alert|evil|javascript|data:|style|foreignObject|iframe/i,
    );
  });

  it("rejects entity declarations and non-SVG input", () => {
    expect(() => sanitizeSvg('<!DOCTYPE svg [<!ENTITY a "aaaa">]><svg/>')).toThrow("entities");
    expect(() => sanitizeSvg("<html><body>hi</body></html>")).toThrow("Not an SVG");
  });
});

describe("archive limits", () => {
  const entry = (path: string, uncompressedBytes = 10, compressedBytes = 10) => ({
    path,
    uncompressedBytes,
    compressedBytes,
  });

  it("accepts an ordinary archive", () => {
    expect(() => assertArchiveWithinLimits([entry("tokens/colour.json")])).not.toThrow();
  });

  it.each(["../escape", "a/../../b", "/etc/passwd", "C:\\x", "a\\..\\b"])(
    "rejects path %s",
    (path) => {
      expect(() => assertArchiveWithinLimits([entry(path)])).toThrow("unsafe file path");
    },
  );

  it("rejects bombs and oversized archives", () => {
    const { archive } = UPLOAD_LIMITS;
    expect(() => assertArchiveWithinLimits([entry("a", 20_000_000, 1000)])).toThrow("ratio");
    expect(() => assertArchiveWithinLimits([entry("a", archive.maxEntryBytes + 1, 1e8)])).toThrow(
      "too large",
    );
    expect(() =>
      assertArchiveWithinLimits(Array.from({ length: 11 }, (_, i) => entry(`${i}`, 50e6, 50e6))),
    ).toThrow("total size");
    expect(() =>
      assertArchiveWithinLimits(Array.from({ length: archive.maxEntries + 1 }, () => entry("a"))),
    ).toThrow("too many");
  });
});

describe("errors, secrets and policy", () => {
  it("hides unexpected errors", () => {
    expect(toPublicError(new Error("password=hunter2"))).toEqual({
      code: "internal",
      message: "Something went wrong. Please try again.",
      status: 500,
    });
    expect(toPublicError(new AppError("forbidden", "No")).status).toBe(403);
  });

  it("reports invalid fields without echoing values", () => {
    expect(() => parseInput(z.object({ email: z.email() }), { email: "secret-value" })).toThrow(
      /^Invalid input: email$/,
    );
  });

  it("redacts sensitive keys", () => {
    expect(redact({ a: { apiKey: "x", note: "ok" } })).toEqual({
      a: { apiKey: "[redacted]", note: "ok" },
    });
  });

  it("recognises privileged Supabase keys", () => {
    const jwt = (role: string) =>
      `h.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.s`;
    expect(isPrivilegedKey("sb_secret_abc")).toBe(true);
    expect(isPrivilegedKey(jwt("service_role"))).toBe(true);
    expect(isPrivilegedKey(jwt("anon"))).toBe(false);
    expect(isPrivilegedKey("sb_publishable_abc")).toBe(false);
  });

  it("builds a strict production policy", () => {
    const csp = buildContentSecurityPolicy({
      nonce: "n",
      isDev: false,
      supabaseUrl: "https://abc.supabase.co",
    });
    expect(csp).toContain("script-src 'self' 'nonce-n' 'strict-dynamic';");
    expect(csp).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("orders workspace roles", () => {
    expect(hasAtLeast("admin", "editor")).toBe(true);
    expect(hasAtLeast("viewer", "editor")).toBe(false);
  });
});
