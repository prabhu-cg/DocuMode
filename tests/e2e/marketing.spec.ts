import { expect, test } from "@playwright/test";

// No test here completes a form submission, so nothing is written.

const ROUTES = [
  ["/", "Your design system deserves better documentation."],
  ["/features", "Features, with what is ready marked"],
  ["/integrations", "Built to outlast any one design tool"],
  ["/pricing", "Provisional pricing"],
  ["/about", "Documentation people can trust"],
  ["/contact", "Contact us"],
  ["/privacy", "Privacy notice"],
  ["/terms", "Terms"],
] as const;

for (const [path, heading] of ROUTES) {
  test(`${path} renders cleanly with metadata and no sideways scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    page.on("pageerror", (error) => errors.push(error.message));

    const response = await page.goto(path);
    expect(response!.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);

    const meta = (selector: string, attribute = "content") =>
      page.locator(selector).first().getAttribute(attribute);
    expect(await page.title()).toContain(path === "/" ? "DocuMode" : "· DocuMode");
    expect(await meta('meta[name="description"]')).toBeTruthy();
    expect(new URL((await meta('link[rel="canonical"]', "href"))!).pathname).toBe(path);
    expect(await meta('meta[property="og:image"]')).toMatch(/\/og\.png$/);
    const robots = await meta('meta[name="robots"]');
    expect(robots!.startsWith("noindex")).toBe(path === "/privacy" || path === "/terms");

    // Every control has a name and every image has alternative text.
    const unnamed = await page.evaluate(
      () =>
        [
          ...document.querySelectorAll<HTMLElement>(
            "a, button, input:not([type='hidden']), select, textarea",
          ),
        ].filter(
          (el) =>
            !el.closest("[aria-hidden='true']") &&
            !(el.innerText?.trim() || el.getAttribute("aria-label")) &&
            !(el as HTMLInputElement).labels?.length,
        ).length,
    );
    expect(unnamed).toBe(0);
    await expect(page.locator("img:not([alt])")).toHaveCount(0);

    // One filled primary per page. The hidden pressed state of toggles does not count.
    const primaries = await page.evaluate(
      () =>
        [...document.querySelectorAll("main a, main button")].filter((el) =>
          el.classList.contains("bg-primary"),
        ).length,
    );
    expect(primaries).toBeLessThanOrEqual(1);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });
}

test("navigates between pages, on small screens through the menu", async ({ page, isMobile }) => {
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
  const nav = page.getByRole("navigation", { name: isMobile ? "Mobile" : "Main" });
  await nav.getByRole("link", { name: "Pricing" }).click();
  await expect(page).toHaveURL(/\/pricing$/);
  if (isMobile) await expect(nav).toBeHidden();
  else
    await expect(nav.getByRole("link", { name: "Pricing" })).toHaveAttribute(
      "aria-current",
      "page",
    );
});

test("closes the mobile menu with Escape", async ({ page, isMobile }) => {
  test.skip(!isMobile, "mobile only");
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu" });
  await button.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
  await expect(button).toBeFocused();
});

test("shows that importing again leaves written text alone", async ({ page }) => {
  await page.goto("/");
  const story = page.getByRole("figure").first();
  const again = story.getByRole("button", { name: "Import again" });
  await again.scrollIntoViewIfNeeded();
  await again.click();
  await expect(again).toHaveAttribute("aria-pressed", "true");
  await expect(story.getByText("To review")).toBeVisible();
  await expect(story.getByText("Use one primary button in a view.")).toBeVisible();
  await expect(story.getByText("Kept").first()).toBeVisible();
});

test("advances the story as the page scrolls on large screens", async ({ page, isMobile }) => {
  test.skip(isMobile, "pinned only on large screens");
  await page.goto("/");
  const story = page.getByRole("figure").first();
  await expect(story).toHaveAttribute("data-step", "0");
  for (let i = 0; i < 40; i++) await page.mouse.wheel(0, 200);
  await expect.poll(async () => Number(await story.getAttribute("data-step"))).toBeGreaterThan(1);
});

test("keeps everything visible with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.getByRole("figure").first();
  await expect(story).not.toHaveAttribute("data-step");
  await expect(story.getByText("Marked unavailable")).toBeVisible();
  const hidden = await story.evaluate(
    (el) =>
      [...el.querySelectorAll<HTMLElement>("[data-from]:last-child")].filter(
        (node) => getComputedStyle(node).opacity !== "1",
      ).length,
  );
  expect(hidden).toBe(0);
});

test("shows the story without scripting", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByText("The main way to move a task forward.")).toBeVisible();
  // No button could reach the re-import state, so it is the one shown.
  await expect(page.getByText("To review")).toBeVisible();
  await expect(page.getByRole("button", { name: "Record" })).toBeHidden();
  await context.close();
});

test("keeps the device the same size through every step", async ({ page, isMobile }) => {
  test.skip(isMobile, "stacked rows size to what is visible");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.getByRole("figure").first();
  const heights: number[] = [];
  for (const name of ["Read", "Record", "Write", "Import again"]) {
    await story.getByRole("button", { name, exact: true }).click();
    heights.push(
      await story.getByRole("table").evaluate((el) => el.getBoundingClientRect().height),
    );
  }
  expect(new Set(heights).size).toBe(1);
});

test("opens a question", async ({ page }) => {
  await page.goto("/");
  const answer = page.getByText("Not yet. Workspaces, roles");
  await expect(answer).toBeHidden();
  await page.getByText("Can I use DocuMode today?").click();
  await expect(answer).toBeVisible();
});

test("does not accept an invalid waitlist address", async ({ page }) => {
  await page.goto("/");
  const field = page.locator("#waitlist").getByLabel("Email address");
  await field.fill("not-an-address");
  await page.locator("#waitlist").getByRole("button", { name: "Join the waitlist" }).click();
  expect(await field.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("publishes a sitemap, robots rules and a social image", async ({ request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/features", "/pricing", "/contact"]) expect(sitemap).toContain(path);
  expect(sitemap).not.toContain("/privacy");
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /w/");
  expect(robots).toContain("Sitemap:");
  const image = await request.get("/og.png");
  expect(image.headers()["content-type"]).toBe("image/png");
});

test("keeps private pages out of search results", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
