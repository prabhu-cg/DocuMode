import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

/**
 * The read-only example design system, as a new account meets it. It needs no workspace, has no way to
 * change anything, and is reachable from every place a newcomer looks. Temporary users are removed after.
 */
const run = crypto.randomUUID().slice(0, 8);
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  {
    auth: { persistSession: false },
  },
);
const email = `e2e-${run}-example@example.com`;
let userId = "";

test.afterAll(async () => {
  await admin.from("workspaces").delete().like("slug", `e2e-${run}-%`);
  if (userId) await admin.auth.admin.deleteUser(userId);
});

/** Nothing on a read-only page should be able to change anything. */
async function expectReadOnly(page: Page) {
  await expect(page.locator("form, textarea, input:not([type=hidden])")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: /^(Save|Delete|Import|Publish|Generate|Confirm)/ }),
  ).toHaveCount(0);
}

test("a new account can explore a finished example before creating anything", async ({
  page,
  browser,
  request,
}) => {
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;
  await page.goto(`/auth/callback?type=magiclink&token_hash=${link.data.properties.hashed_token}`);

  await test.step("it is offered at onboarding, before any workspace exists", async () => {
    await page.getByRole("link", { name: "Explore a finished example" }).click();
    await expect(page).toHaveURL(/\/app\/example$/);
    await expect(page.getByText("Read-only sample")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 1, name: "Sample design system" }),
    ).toBeVisible();
    await expectReadOnly(page);
  });

  await test.step("the components show what the file held, and what it did not", async () => {
    await page.getByRole("link", { name: "Components", exact: true }).click();
    await expect(page.getByText("6 components")).toBeVisible();
    await page
      .locator("summary")
      .filter({ hasText: /^\s*Button/ })
      .click();
    await expect(page.getByText("The Figma component has no description.").first()).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.images].some(
            (i) => i.src.includes("/example/previews/button.png") && i.naturalWidth > 0,
          ),
        ),
      )
      .toBe(true);
    await expectReadOnly(page);
  });

  await test.step("the tokens show every mode and the names developers use", async () => {
    await page.getByRole("link", { name: "Tokens", exact: true }).click();
    await expect(page.getByText("brand / primary").first()).toBeVisible();
    await expect(page.getByText("var(--color-primary)").first()).toBeVisible();
    await expectReadOnly(page);
  });

  await test.step("the documentation marks what each block rests on", async () => {
    await page.getByRole("link", { name: "Documentation", exact: true }).click();
    await page
      .getByRole("navigation", { name: "Pages" })
      .getByRole("link", { name: "Button", exact: true })
      .click();
    await expect(page.getByText("Extracted from file").first()).toBeVisible();
    await expect(page.getByText("Suggested", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Written by you").first()).toBeVisible();
    await expectReadOnly(page);
  });

  await test.step("the published site leaves unanswered prompts off, in any template", async () => {
    await page.getByRole("link", { name: "Published site" }).click();
    for (const template of ["Minimal", "Editorial", "Technical"]) {
      await page
        .getByRole("navigation", { name: "Template" })
        .getByRole("link", { name: template })
        .click();
      await expect(page.getByText("Describe when to use this component")).toHaveCount(0);
    }
    await page.getByRole("link", { name: "Button", exact: true }).first().click();
    await expect(page.getByText("Use one primary button in a view").first()).toBeVisible();
    // One page, one h1: the example's heading, with the site's own title beneath it.
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expectReadOnly(page);
  });

  await test.step("it exports like a real design system", async () => {
    const md = await page.request.get("/app/example/export?format=markdown");
    expect(md.status()).toBe(200);
    expect(await md.text()).toContain("# Sample design system");
    const json = await (await page.request.get("/app/example/export?format=json")).json();
    expect(json.format).toBe("documode.documentation");
    expect(json.components).toHaveLength(6);
    expect((await page.request.get("/app/example/export?format=pdf")).status()).toBe(400);
  });

  await test.step("a signed-out visitor gets none of it", async () => {
    expect(
      (await request.get("/app/example/export?format=json", { maxRedirects: 0 })).status(),
    ).toBe(401);
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto("/app/example");
    await expect(visitor).toHaveURL(/\/sign-in/);
    await expect(visitor.getByText("Sample design system")).toHaveCount(0);
  });

  await test.step("with a workspace, the sidebar and quick actions lead there too", async () => {
    await page.goto("/app");
    await page.getByLabel("Name your workspace").fill(`e2e-${run}-example`);
    await page.getByRole("button", { name: "Create workspace" }).click();
    await expect(page).toHaveURL(/design-systems\/new/);
    await page.goto("/app");
    await page
      .getByRole("navigation", { name: "Workspace" })
      .getByRole("link", { name: "Example", exact: true })
      .click();
    await expect(page).toHaveURL(/\/app\/example$/);
    await page.getByRole("button", { name: "Quick actions" }).click();
    await expect(page.getByRole("menuitem", { name: /Explore the example/ })).toBeVisible();
  });
});
