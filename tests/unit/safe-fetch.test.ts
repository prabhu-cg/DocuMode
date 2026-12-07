import type { LookupAddress } from "node:dns";
import { describe, expect, it, vi } from "vitest";
import { safeFetch } from "@/lib/security/safe-url";

const answers = vi.hoisted(() => ({ current: [] as { address: string; family: number }[] }));

// Only the DNS answer is faked; the real https stack calls the guarded lookup.
vi.mock("node:dns", async (importOriginal) => ({
  ...(await importOriginal<typeof import("node:dns")>()),
  lookup: (
    _host: string,
    _options: unknown,
    callback: (error: null, addresses: LookupAddress[]) => void,
  ) => callback(null, answers.current),
}));

describe("safeFetch DNS guard", () => {
  it.each([
    [[{ address: "127.0.0.1", family: 4 }]],
    [[{ address: "169.254.169.254", family: 4 }]],
    [[{ address: "::1", family: 6 }]],
    // One bad answer among good ones is enough to refuse.
    [
      [
        { address: "93.184.216.34", family: 4 },
        { address: "10.0.0.1", family: 4 },
      ],
    ],
    [[]],
  ])("refuses a host resolving to %j", async (addresses) => {
    answers.current = addresses;
    await expect(
      safeFetch("https://rebind.example.com/", { maxBytes: 10, timeoutMs: 2000 }),
    ).rejects.toMatchObject({ code: "unsafe_content" });
  });
});
