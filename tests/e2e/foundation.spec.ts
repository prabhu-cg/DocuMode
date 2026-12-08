import { expect, test } from "@playwright/test";

test("renders the foundation page under a strict CSP without errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/foundation");
  const csp = response!.headers()["content-security-policy"]!;
  expect(csp).toContain("'strict-dynamic'");
  expect(csp).not.toContain("unsafe-eval");
  expect(response!.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response!.headers()["x-powered-by"]).toBeUndefined();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Foundation reference");
  // Hydration proves the nonce reached the framework scripts.
  await page.waitForFunction(() => "next" in window);
  await page.waitForLoadState("networkidle");
  expect(errors).toEqual([]);
});

test("applies tokens in both themes", async ({ page }) => {
  await page.goto("/foundation");
  const background = (theme: string) =>
    page
      .getByRole("region", { name: `${theme} theme` })
      .getByRole("button", { name: "Outline" })
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(await background("light")).toBe("rgb(255, 255, 255)");
  expect(await background("dark")).toBe("rgb(20, 19, 18)");
});

test("sets headings in Newsreader and interface text in DM Sans", async ({ page }) => {
  await page.goto("/foundation");
  const font = (selector: string) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return `${style.fontFamily.split(",")[0]} ${style.fontWeight}`;
      });
  expect(await font("h1")).toMatch(/Newsreader.* 500$/);
  expect(await font("h3")).toMatch(/DM.Sans.* 600$/);
});

test("does not scroll sideways", async ({ page }) => {
  await page.goto("/foundation");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("exposes only liveness on the health endpoint", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(await response.json()).toEqual({ status: "ok" });
});

test("shows a safe not-found page", async ({ page }) => {
  const response = await page.goto("/nope");
  expect(response!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});
