import { beforeEach, describe, expect, it, vi } from "vitest";
import { joinWaitlist, submitContact } from "@/modules/leads";

const db = vi.hoisted(() => ({
  error: null as { code: string; message: string } | null,
  rows: [] as unknown[],
}));
const limit = vi.hoisted(() => vi.fn());

const deferred = vi.hoisted(() => [] as (() => Promise<void>)[]);
vi.mock("next/server", () => ({ after: (task: () => Promise<void>) => deferred.push(task) }));
vi.mock("@/lib/env/public", () => ({ isSupabaseConfigured: () => true }));
vi.mock("@/lib/security/rate-limit", () => ({ enforceRateLimit: limit }));
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: () => ({
      insert: (row: unknown) => {
        if (!db.error) db.rows.push(row);
        const result = { error: db.error, data: db.error ? null : { id: "record-1" } };
        // Awaitable on its own, or followed by .select().single() as the contact path does.
        return Object.assign(Promise.resolve(result), {
          select: () => ({ single: async () => result }),
        });
      },
    }),
  }),
}));

const person = { ip: "203.0.113.5", honeypot: "" };
const contact = {
  name: " Sam ",
  email: "Sam@Example.com",
  topic: "general",
  message: "How do imports work?",
};

beforeEach(() => {
  db.error = null;
  db.rows = [];
  limit.mockReset();
  deferred.length = 0;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("waitlist", () => {
  it("stores a normalised address and limits by network", async () => {
    await joinWaitlist({ email: " A@Example.com ", source: "home" }, person);
    expect(db.rows).toEqual([{ email: "a@example.com", source: "home" }]);
    expect(limit).toHaveBeenCalledWith("waitlist", expect.stringMatching(/^[0-9a-f]{64}$/));
  });

  it("treats joining twice as accepted", async () => {
    db.error = { code: "23505", message: "duplicate" };
    await expect(
      joinWaitlist({ email: "a@example.com", source: "home" }, person),
    ).resolves.toBeUndefined();
  });

  it("does not report success when storing fails", async () => {
    db.error = { code: "XX000", message: "down" };
    await expect(
      joinWaitlist({ email: "a@example.com", source: "home" }, person),
    ).rejects.toMatchObject({ code: "internal" });
  });

  it.each([[{ email: "nope", source: "home" }], [{ email: "a@example.com", source: "elsewhere" }]])(
    "rejects %j without storing",
    async (input) => {
      await expect(joinWaitlist(input, person)).rejects.toMatchObject({
        code: "validation_failed",
      });
      expect(db.rows).toEqual([]);
    },
  );

  it("refuses a filled honeypot, openly", async () => {
    await expect(
      joinWaitlist({ email: "a@example.com", source: "home" }, { ...person, honeypot: "x" }),
    ).rejects.toThrow("automated");
    expect(db.rows).toEqual([]);
  });
});

describe("contact", () => {
  it("stores trimmed input with a fingerprint", async () => {
    await expect(submitContact(contact, person)).resolves.toBe("received");
    expect(db.rows[0]).toMatchObject({ name: "Sam", email: "sam@example.com" });
  });

  it("gives the same fingerprint to the same message differently spaced", async () => {
    await submitContact(contact, person);
    await submitContact({ ...contact, message: "how  do imports\nWORK?" }, person);
    const [a, b] = db.rows as { fingerprint: string }[];
    expect(a!.fingerprint).toBe(b!.fingerprint);
  });

  it("reports a repeat as a duplicate", async () => {
    db.error = { code: "23505", message: "duplicate" };
    await expect(submitContact(contact, person)).resolves.toBe("duplicate");
  });

  it.each([
    { ...contact, message: "short" },
    { ...contact, topic: "other" },
    { ...contact, name: "  " },
    { ...contact, message: "http://a http://b http://c http://d" },
  ])("rejects bad input %#", async (input) => {
    await expect(submitContact(input, person)).rejects.toMatchObject({ code: "validation_failed" });
    expect(db.rows).toEqual([]);
  });
});

describe("contact notification", () => {
  const send = vi.fn(async () => new Response("{}", { status: 201 }));
  const runDeferred = () => Promise.all(deferred.map((task) => task()));

  beforeEach(() => {
    send.mockClear();
    vi.stubGlobal("fetch", send);
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "test-token");
    vi.stubEnv("GITHUB_ISSUES_REPO", "owner/repo");
  });

  it("opens an issue carrying no personal data, because the repository is public", async () => {
    await submitContact(contact, person);
    await runDeferred();
    expect(send).toHaveBeenCalledOnce();
    const [url, init] = send.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.github.com/repos/owner/repo/issues");
    const body = String(init.body);
    expect(body).toContain("General question");
    expect(body).toContain("record-1");
    expect(body).not.toMatch(/sam|example\.com|how do imports|203\.0\.113/i);
  });

  it("does nothing for a duplicate or when it is not configured", async () => {
    db.error = { code: "23505", message: "duplicate" };
    await submitContact(contact, person);
    db.error = null;
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "");
    await submitContact(contact, person);
    await runDeferred();
    expect(send).not.toHaveBeenCalled();
  });

  it("still accepts the message when GitHub fails", async () => {
    send.mockRejectedValueOnce(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(submitContact(contact, person)).resolves.toBe("received");
    await expect(runDeferred()).resolves.toBeDefined();
  });
});
