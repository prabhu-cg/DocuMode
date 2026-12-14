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
  await expect(story).toHaveAttribute("data-step", "3");
  await expect(story.getByText("your words stay put")).toBeVisible();
});

test("puts real screenshots of the app on the laptop, and says what they are", async ({ page }) => {
  await page.goto("/");
  const story = page.getByRole("figure").first();
  const images = story.getByRole("img");
  await expect(images).toHaveCount(4);
  // Each one has loaded (not a broken or empty image) and describes what it shows.
  await expect
    .poll(async () =>
      images.evaluateAll((all) =>
        all.every(
          (img) => (img as HTMLImageElement).complete && (img as HTMLImageElement).naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
  for (const alt of await images.evaluateAll((all) =>
    all.map((i) => i.getAttribute("alt") ?? ""),
  )) {
    expect(alt.length).toBeGreaterThan(40);
  }
  await expect(story.getByText("made-up sample design system")).toBeVisible();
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
  // It rests on "Write": the first three screens are shown, with a fade rather than a wipe.
  const opacities = await story.evaluate((el) =>
    [...el.querySelectorAll<HTMLElement>("[data-index]")].map(
      (node) => getComputedStyle(node).opacity,
    ),
  );
  expect(opacities).toEqual(["1", "1", "1", "0"]);
  await story.getByRole("button", { name: "Import again" }).click();
  await expect
    .poll(async () =>
      story.evaluate((el) =>
        [...el.querySelectorAll<HTMLElement>("[data-index]")].map(
          (node) => getComputedStyle(node).opacity,
        ),
      ),
    )
    .toEqual(["1", "1", "1", "1"]);
});

test("shows the story without scripting", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  // No button could reach the re-import state, so it is the one shown, with the screen drawn in full.
  // Playwright's text matchers skip <noscript> and ignore CSS, so read what the browser renders.
  const rendered = await page
    .locator("figcaption")
    .first()
    .evaluate((el) => (el as HTMLElement).innerText);
  expect(rendered).toContain("your words stay put");
  expect(rendered).not.toContain("You add what only your team knows");
  await expect(page.getByRole("button", { name: "Record" })).toBeHidden();
  // The ring follows the chosen step; with none chosen it would sit on the wrong screen.
  await expect(page.locator("[data-ring]")).toBeHidden();
  await expect(page.getByAltText(/review screen after importing a changed file/)).toBeVisible();
  await context.close();
});

test("keeps the device the same size through every step", async ({ page, isMobile }) => {
  test.skip(isMobile, "the phone layout is not pinned");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const story = page.getByRole("figure").first();
  const sizes: string[] = [];
  for (const name of ["Read", "Record", "Write", "Import again"]) {
    await story.getByRole("button", { name, exact: true }).click();
    sizes.push(
      await story
        .locator("[data-index]")
        .first()
        .evaluate((el) => {
          const box = el.parentElement!.getBoundingClientRect();
          return `${Math.round(box.width)}x${Math.round(box.height)}`;
        }),
    );
  }
  expect(new Set(sizes).size).toBe(1);
});

test("opens a question", async ({ page }) => {
  await page.goto("/");
  const answer = page.getByText("Not yet. The app is built and works");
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
