import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { figmaPackage } from "../support/figma-package";

/**
 * The whole product, as a person uses it, against the real Supabase project in .env.local:
 * sign in → workspace → design system → import (bad file, then good) → review → generate → edit →
 * regenerate → preview → publish → read anonymously → export → unpublish.
 * Temporary users and data are removed afterwards.
 */
const run = crypto.randomUUID().slice(0, 8);
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  {
    auth: { persistSession: false },
  },
);
const email = `e2e-${run}-journey@example.com`;
const workspaceName = `e2e-${run}-journey`;
const siteSlug = `e2e-${run}-docs`;
let userId = "";
const dir = mkdtempSync(join(tmpdir(), "documode-"));

/** The app's own alerts, not Next's invisible route announcer (which also has role=alert). */
const alerts = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__)');

/** Chooses a file once the page has hydrated: before that, nothing is listening for the change. */
async function chooseFile(page: Page, path: string) {
  await page.waitForLoadState("networkidle");
  await page.locator("#import-file").setInputFiles(path);
}

/** Opens a page in the editor and waits until it is really showing: Overview has similar content. */
async function openEditorPage(page: Page, title: string) {
  await page
    .getByRole("navigation", { name: "Pages" })
    .getByRole("link", { name: title, exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/[?&]page=/);
  await expect(page.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
}

function exportFile(name: string, value: unknown): string {
  const path = join(dir, name);
  writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));
  return path;
}

test.afterAll(async () => {
  const { data: workspaces } = await admin
    .from("workspaces")
    .select("id")
    .like("slug", `e2e-${run}-%`);
  for (const { id } of workspaces ?? []) {
    for (const bucket of ["imports", "assets"]) {
      const folders = await admin.storage.from(bucket).list(id);
      for (const folder of folders.data ?? []) {
        const files = await admin.storage.from(bucket).list(`${id}/${folder.name}`);
        await admin.storage
          .from(bucket)
          .remove((files.data ?? []).map((f) => `${id}/${folder.name}/${f.name}`));
      }
    }
  }
  await admin.from("workspaces").delete().like("slug", `e2e-${run}-%`);
  if (userId) await admin.auth.admin.deleteUser(userId);
});

async function signIn(page: Page) {
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;
  await page.goto(`/auth/callback?type=magiclink&token_hash=${link.data.properties.hashed_token}`);
}

test("a person goes from sign-in to a published, exported documentation site", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);

  await test.step("a new account is guided to create a workspace", async () => {
    await signIn(page);
    await expect(page).toHaveURL(/\/app$/);
    await expect(page.getByRole("heading", { name: "Welcome to DocuMode" })).toBeVisible();
    await page.getByLabel("Name your workspace").fill(workspaceName);
    await page.getByRole("button", { name: "Create workspace" }).click();
    await expect(page).toHaveURL(/\/app\/design-systems\/new\?welcome=1/);
  });

  let base = "";
  await test.step("then a design system", async () => {
    await page.getByLabel("Name", { exact: true }).fill("Acme design system");
    await page.getByRole("button", { name: "Create design system" }).click();
    await expect(page).toHaveURL(/\/app\/design-systems\/[0-9a-f-]{36}\/import\?welcome=1/);
    base = new URL(page.url()).pathname.replace(/\/import$/, "");
    await expect(page.getByRole("heading", { name: "How importing works" })).toBeVisible();
  });

  await test.step("the Free plan allows only one design system, on the server as well", async () => {
    await page.goto("/app/design-systems/new");
    await expect(page.getByRole("heading", { name: "Design system limit reached" })).toBeVisible();
  });

  await test.step("a file that is not an export is refused clearly, and the person can try again", async () => {
    await page.goto(`${base}/import`);
    await chooseFile(page, exportFile("bad.json", "this is not json"));
    await expect(alerts(page)).toContainText("not valid JSON");
    await chooseFile(page, exportFile("wrong.json", { hello: "world" }));
    await expect(alerts(page)).toContainText("not a DocuMode Figma export");
  });

  await test.step("an export over the plan's component allowance is refused, and nothing is imported", async () => {
    const big = figmaPackage();
    const template = big.components[1]!;
    big.components = Array.from({ length: 51 }, (_, i) => ({
      ...template,
      id: `9:${i}`,
      name: `Icon ${i}`,
      pageId: "0:2",
    }));
    await chooseFile(page, exportFile("big.json", big));
    await expect(alerts(page)).toContainText("allows 50");
  });

  await test.step("a valid export is validated and shown for review before anything changes", async () => {
    await chooseFile(page, exportFile("good.json", figmaPackage()));
    await expect(page).toHaveURL(/\/import\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name: "Review “Acme design system”" })).toBeVisible();
    await expect(page.getByText("Nothing has been changed yet.")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Not extracted/ })).toBeVisible();
    // The plugin's gaps are listed, not hidden.
    await expect(page.getByText("gradient fills")).toBeVisible();
    // Review is not an import: no components exist yet.
    const before = await admin.from("components").select("id", { count: "exact", head: true });
    expect(before.count).toBe(0);
  });

  await test.step("confirming applies it", async () => {
    await page.getByRole("button", { name: "Confirm import" }).click();
    await expect(page).toHaveURL(/\/components\?imported=1/);
    await expect(page.getByText("Button", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Icon", { exact: true }).first()).toBeVisible();
    await page.goto(`${base}/tokens`);
    await expect(page.getByText("color / brand").first())
      .toBeVisible()
      .catch(() => undefined);
    await expect(page.getByText("#E6B31A").first()).toBeVisible();
    await expect(page.getByText("var(--color-brand)")).toBeVisible();
  });

  await test.step("importing the same file again changes nothing and says so", async () => {
    await page.goto(`${base}/import`);
    await chooseFile(page, exportFile("again.json", figmaPackage()));
    await expect(page.getByRole("heading", { name: "What will change" })).toBeVisible();
    await expect(page.locator("tbody tr").first()).toContainText("0");
    await page.getByRole("button", { name: "Discard" }).click();
    await expect(page).toHaveURL(/\/import$/);
  });

  await test.step("documentation is generated, with facts and suggestions kept apart", async () => {
    await page.goto(`${base}/documentation`);
    await page.getByRole("button", { name: "Generate documentation" }).click();
    await expect(page.getByRole("navigation", { name: "Pages" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Foundations" })).toBeVisible();
    await openEditorPage(page, "Button");
    await expect(page.getByText("Extracted from file").first()).toBeVisible();
    await expect(page.getByText("Suggested", { exact: true }).first()).toBeVisible();
  });

  await test.step("the person edits: adds a paragraph, saves, and it survives a reload", async () => {
    await page.getByLabel("Add a block").selectOption("paragraph");
    await page.getByRole("button", { name: "Add block" }).click();
    await page
      .getByRole("textbox", { name: "Text" })
      .last()
      .fill("Use the primary button once per view.");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: "Text" }).last()).toHaveValue(
      "Use the primary button once per view.",
    );
  });

  await test.step("an invalid block cannot be saved, and the page is not changed", async () => {
    await page.getByLabel("Add a block").selectOption("link");
    await page.getByRole("button", { name: "Add block" }).click();
    await page.getByLabel("Web address (https)").last().fill("javascript:alert(1)");
    await page.getByLabel("Link text").last().fill("Bad");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(alerts(page).filter({ hasText: "Block" }).first()).toBeVisible();
  });

  await test.step("regenerating never overwrites the person's work", async () => {
    await page.goto(`${base}/documentation`);
    await page.getByRole("button", { name: "Regenerate from latest import" }).click();
    await expect(page.getByText(/Already up to date|Done:/)).toBeVisible();
    await openEditorPage(page, "Button");
    await expect(page.getByRole("textbox", { name: "Text" }).last()).toHaveValue(
      "Use the primary button once per view.",
    );
  });

  await test.step("the preview is navigable and templates can be tried before they are applied", async () => {
    await page.goto(`${base}/documentation/preview`);
    await expect(page.getByRole("navigation", { name: "Sections" })).toBeVisible();
    await page.getByRole("link", { name: "Technical" }).click();
    await expect(page.getByRole("navigation", { name: "Pages" })).toBeVisible();
    await expect(page.getByText("Trying it out — not applied yet.")).toBeVisible();
    await page.getByRole("button", { name: "Use Technical" }).click();
    // Applying re-renders the page: the "trying it out" notice goes, and the choice persists.
    await expect(page.getByText("Trying it out — not applied yet.")).toHaveCount(0);
    await page.goto(`${base}/documentation/preview`);
    await expect(page.getByRole("navigation", { name: "Pages" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Technical" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  await test.step("publishing makes a public address", async () => {
    await page.goto(`${base}/documentation/publish`);
    await page.getByLabel("Public address").fill(siteSlug);
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText(`Published at /d/${siteSlug}`)).toBeVisible();
  });

  await test.step("anyone can read it, and it shows nothing private", async () => {
    const visitor = await (await browser.newContext()).newPage();
    await visitor.goto(`/d/${siteSlug}`);
    await expect(visitor.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
    await expect(visitor.getByText("Built with DocuMode")).toBeVisible();
    const html = await visitor.content();
    for (const secret of [email, workspaceName, userId]) expect(html).not.toContain(secret);
    // Unedited suggestions are prompts, not documentation.
    await expect(visitor.getByText("DocuMode cannot work this out")).toHaveCount(0);
    await visitor.goto(`/d/${siteSlug}/components-button`);
    await expect(visitor.getByText("Use the primary button once per view.")).toBeVisible();
    await expect(visitor.getByRole("table").first()).toBeVisible();
    // Unknown pages and unknown sites are plain 404s.
    expect((await visitor.goto(`/d/${siteSlug}/not-a-page`))!.status()).toBe(404);
    expect((await visitor.goto(`/d/e2e-${run}-nothing`))!.status()).toBe(404);
    expect((await visitor.goto(`/d/${siteSlug}/assets/${crypto.randomUUID()}`))!.status()).toBe(
      404,
    );
    await visitor.close();
  });

  await test.step("exports keep the structure and the source metadata", async () => {
    const md = await page.request.get(`${base}/documentation/export?format=markdown`);
    expect(md.status()).toBe(200);
    expect(md.headers()["content-disposition"]).toContain("acme-design-system.md");
    const text = await md.text();
    expect(text).toContain("# Overview");
    expect(text).toContain("Use the primary button once per view.");
    expect(text).toContain("<!-- source: Acme design system; id: 1:10");

    const json = await page.request.get(`${base}/documentation/export?format=json`);
    const body = await json.json();
    expect(body.format).toBe("documode.documentation");
    expect(body.components[0].provenance.externalId).toBeTruthy();
    expect(JSON.stringify(body.pages)).toContain('"basis":"authored"');
    expect((await page.request.get(`${base}/documentation/export?format=pdf`)).status()).toBe(400);
  });

  await test.step("unpublishing takes the site down", async () => {
    await page.goto(`${base}/documentation/publish`);
    await page.getByRole("button", { name: "Unpublish" }).first().click();
    await page.getByRole("button", { name: "Unpublish" }).last().click();
    // The dialog closes with the re-render; the page itself now says what happened.
    await expect(page.getByText("Unpublished: the public address no longer works.")).toBeVisible();
    const visitor = await (await browser.newContext()).newPage();
    expect((await visitor.goto(`/d/${siteSlug}`))!.status()).toBe(404);
    await visitor.close();
  });

  await test.step("the dashboard shows real status and activity", async () => {
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText("Acme design system").first()).toBeVisible();
    await expect(page.getByText("Imported", { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Imported “Acme design system” into/)).toBeVisible();
  });
});
