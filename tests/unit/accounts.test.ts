import { beforeEach, describe, expect, it, vi } from "vitest";
import { slugify, withSuffix } from "@/lib/slug";
import { requireUser, requireWorkspace, safeRedirectPath } from "@/modules/auth";
import { acceptInvitation, getInvitation, hashToken } from "@/modules/workspaces";
import type { Db } from "@/lib/db";

const state = vi.hoisted(() => ({
  configured: true,
  user: null as { id: string } | null,
  workspace: null as { id: string; name: string; slug: string } | null,
  membership: null as { role: string } | null,
}));

// React's cache() only exists in the server component runtime.
vi.mock("react", () => ({ cache: <T>(fn: T) => fn }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/env/public", () => ({
  isSupabaseConfigured: () => state.configured,
  getPublicEnv: () => ({}),
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: state.user }, error: null }) },
    from: (table: string) => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => ({
          data: table === "workspaces" ? state.workspace : state.membership,
          error: null,
        }),
      };
      return query;
    },
  }),
}));

beforeEach(() => {
  state.configured = true;
  state.user = { id: "u1" };
  state.workspace = { id: "w1", name: "Acme", slug: "acme" };
  state.membership = { role: "editor" };
});

describe("access guards", () => {
  it("rejects a signed-out caller", async () => {
    state.user = null;
    await expect(requireUser()).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("fails closed when Supabase is not configured", async () => {
    state.configured = false;
    await expect(requireUser()).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("hides a workspace the caller cannot see or does not belong to", async () => {
    state.membership = null;
    await expect(requireWorkspace("acme", "viewer")).rejects.toMatchObject({ code: "not_found" });
    state.workspace = null;
    await expect(requireWorkspace("acme", "viewer")).rejects.toMatchObject({ code: "not_found" });
  });

  it("enforces the required role", async () => {
    await expect(requireWorkspace("acme", "editor")).resolves.toMatchObject({ role: "editor" });
    await expect(requireWorkspace("acme", "admin")).rejects.toMatchObject({ code: "forbidden" });
  });
});

describe("return paths", () => {
  it("keeps a path on this site", () => {
    expect(safeRedirectPath("/invite/abc")).toBe("/invite/abc");
  });

  it.each([
    null,
    "",
    "https://evil.test",
    "//evil.test",
    "/\\evil.test",
    "/\t/evil.test",
    "javascript:x",
  ])("replaces %j", (value) => {
    expect(safeRedirectPath(value)).toBe("/workspaces");
  });
});

describe("slugs", () => {
  const valid = /^[a-z0-9]+(-[a-z0-9]+)*$/;

  it.each([
    ["Acme Design System", "acme-design-system"],
    ["  Café — Ünïcode!  ", "cafe-unicode"],
    ["日本語", "workspace"],
    ["---", "workspace"],
  ])("turns %j into %s", (name, slug) => {
    expect(slugify(name, "workspace")).toBe(slug);
  });

  it("stays within the database limit, with or without a suffix", () => {
    const long = slugify("a ".repeat(100), "x");
    for (const slug of [long, withSuffix(long)]) {
      expect(slug).toMatch(valid);
      expect(slug.length).toBeLessThanOrEqual(60);
    }
  });
});

describe("invitation tokens", () => {
  const db = { rpc: vi.fn() } as unknown as Db;

  it("hashes the way the database does", () => {
    expect(hashToken("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("rejects a malformed token without querying", async () => {
    await expect(getInvitation(db, "../etc")).resolves.toEqual({ status: "invalid" });
    await expect(acceptInvitation(db, "short")).rejects.toMatchObject({ code: "not_found" });
    expect(db.rpc).not.toHaveBeenCalled();
  });
});
