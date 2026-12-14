import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";

const run = crypto.randomUUID().slice(0, 8);
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  {
    auth: { persistSession: false },
  },
);
const userIds: string[] = [];
const workspaceName = (who: string) => `e2e-${run}-${who}`;

/** Creates a confirmed user and signs them in through the real callback. No email is sent. */
async function signIn(browser: Browser, who: string): Promise<{ page: Page; email: string }> {
  const email = `e2e-${run}-${who}@example.com`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) throw created.error;
  userIds.push(created.data.user.id);
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;

  const page = await (await browser.newContext()).newPage();
  await page.goto(`/auth/callback?type=magiclink&token_hash=${link.data.properties.hashed_token}`);
  await expect(page).toHaveURL(/\/app$/);
  return { page, email };
}

/** A new account has no workspace: onboarding creates the first one. */
async function onboard(page: Page, name: string) {
  await page.getByLabel("Name your workspace").fill(name);
  await page.getByRole("button", { name: "Create workspace" }).click();
  await expect(page).toHaveURL(/\/app\/design-systems\/new\?welcome=1/);
}

test.afterAll(async () => {
  // Workspaces first: a sole owner cannot be deleted while their workspace exists.
  await admin.from("workspaces").delete().like("slug", `e2e-${run}-%`);
  for (const id of userIds) await admin.auth.admin.deleteUser(id);
});

test("two accounts stay isolated until one invites the other", async ({ browser }) => {
  const alice = await signIn(browser, "alice");
  const bob = await signIn(browser, "bob");

  await onboard(alice.page, workspaceName("alice"));
  await alice.page.getByLabel("Name", { exact: true }).fill("Core system");
  await alice.page.getByRole("button", { name: "Create design system" }).click();
  await expect(alice.page).toHaveURL(/\/app\/design-systems\/[0-9a-f-]{36}\/import/);
  const systemId = alice.page.url().match(/design-systems\/([0-9a-f-]{36})/)![1]!;
  const system = `/app/design-systems/${systemId}`;
  await onboard(bob.page, workspaceName("bob"));

  await test.step("Bob cannot reach Alice's design system by any route", async () => {
    for (const path of [
      system,
      `${system}/import`,
      `${system}/components`,
      `${system}/tokens`,
      `${system}/documentation`,
      `${system}/documentation/preview`,
      `${system}/documentation/publish`,
      `${system}/settings`,
    ]) {
      await bob.page.goto(path);
      await expect(bob.page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    }
    for (const path of [
      `${system}/documentation/export?format=json`,
      `${system}/assets/${crypto.randomUUID()}`,
    ]) {
      expect((await bob.page.request.get(path)).status()).toBe(404);
    }
    await bob.page.goto("/app/design-systems");
    await expect(bob.page.getByText("Core system")).toHaveCount(0);
    await bob.page.goto("/app/members");
    await expect(bob.page.getByText(alice.email)).toHaveCount(0);
  });

  await test.step("Bob cannot switch into Alice's workspace", async () => {
    await bob.page.goto(`/app/switch/${workspaceName("alice")}`);
    await expect(bob.page).toHaveURL(/\/app$/);
    await expect(bob.page.getByText(workspaceName("alice"))).toHaveCount(0);
  });

  const invitePath = await test.step("Alice invites Bob as a viewer", async () => {
    await alice.page.goto("/app/members");
    await alice.page.getByLabel("Email address").fill(bob.email);
    await alice.page.getByLabel("Role", { exact: true }).selectOption("viewer");
    await alice.page.getByRole("button", { name: "Create link" }).click();
    const link = await alice.page.getByLabel("Invitation link").inputValue();
    return new URL(link).pathname;
  });

  await test.step("someone else cannot use the link", async () => {
    const carol = await signIn(browser, "carol");
    await carol.page.goto(invitePath);
    await expect(carol.page.getByText("different email address")).toBeVisible();
  });

  await test.step("Bob joins and can read but not change", async () => {
    await bob.page.goto(invitePath);
    await bob.page.getByRole("button", { name: "Join workspace" }).click();
    await expect(bob.page).toHaveURL(/\/app$/);
    await bob.page.goto("/app/design-systems");
    await expect(bob.page.getByText("Core system")).toBeVisible();
    await expect(bob.page.getByRole("button", { name: "New design system" })).toHaveCount(0);
    await expect(bob.page.getByRole("button", { name: /^(Rename|Delete) / })).toHaveCount(0);
    await bob.page.goto(`${system}/import`);
    await expect(bob.page.getByText("Your role is read-only")).toBeVisible();
    await expect(bob.page.locator("#import-file")).toHaveCount(0);
    await bob.page.goto(`${system}/documentation/publish`);
    await expect(bob.page.getByText("Only workspace owners and admins can publish.")).toBeVisible();
    await bob.page.goto(invitePath);
    await expect(bob.page.getByText("already been used")).toBeVisible();
  });

  await test.step("removal takes access away at once", async () => {
    await alice.page.goto("/app/members");
    await alice.page
      .getByRole("listitem")
      .filter({ hasText: bob.email })
      .getByRole("button", { name: "Remove" })
      .click();
    await alice.page.getByRole("button", { name: "Remove member" }).click();
    await expect(alice.page.getByText(bob.email)).toHaveCount(0);
    await bob.page.goto(system);
    await expect(bob.page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  await test.step("rename and delete from the cards", async () => {
    await alice.page.goto("/app/design-systems");
    await alice.page.getByRole("button", { name: "Rename Core system" }).click();
    await alice.page.getByLabel("New name for Core system").fill("Core system v2");
    await alice.page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(alice.page.getByRole("link", { name: "Core system v2" })).toBeVisible();

    await alice.page.goto("/workspaces");
    await alice.page.getByRole("button", { name: "New workspace" }).first().click();
    await alice.page.getByRole("textbox", { name: "Name", exact: true }).fill(`e2e-${run}-spare`);
    await alice.page.getByRole("button", { name: "Create workspace" }).click();
    await expect(alice.page).toHaveURL(/\/app\/design-systems\/new/);
    await alice.page.goto("/workspaces");
    await alice.page.getByRole("button", { name: `Delete e2e-${run}-spare` }).click();
    await alice.page.getByRole("button", { name: "Delete workspace" }).click();
    await expect(alice.page.getByRole("link", { name: `e2e-${run}-spare` })).toHaveCount(0);
  });

  await test.step("rename and delete a design system from its settings", async () => {
    await alice.page.goto(`/app/switch/${workspaceName("alice")}?to=${system}/settings`);
    await alice.page.getByRole("textbox", { name: "Name", exact: true }).fill("Renamed system");
    await alice.page.getByRole("button", { name: "Save changes" }).click();
    await expect(alice.page.getByRole("heading", { level: 1 })).toHaveText("Renamed system");
    await alice.page.getByRole("button", { name: "Delete design system" }).click();
    await alice.page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(alice.page).toHaveURL(/\/app\/design-systems$/);
    await expect(alice.page.getByText("No design systems yet")).toBeVisible();
  });
});
