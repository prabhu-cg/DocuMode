import { expect, test } from "@playwright/test";

// None of these send email or write data.

test("offers sign-in from the website", async ({ page }) => {
  await page.goto("/sign-in");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.getByLabel("Email address")).toHaveAttribute("type", "email");
});

for (const path of [
  "/app",
  "/app/design-systems",
  "/app/design-systems/new",
  "/app/members",
  "/app/example",
  "/app/example/components",
  "/app/example/tokens",
  "/app/example/documentation",
  "/app/example/preview",
  "/app/profile",
  `/app/design-systems/${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}`,
  `/app/design-systems/${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}/documentation`,
  "/workspaces",
  "/w/someone",
  "/w/someone/members",
  "/w/someone/design-systems/x",
  `/invite/${"a".repeat(43)}`,
]) {
  test(`protects ${path.replace(/[0-9a-f]{8}-0000-4000-8000-0{12}/g, ":id").slice(0, 60)} and remembers where to return`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in/);
    expect(new URL(page.url()).searchParams.get("next")).toBeTruthy();
  });
}

test("explains a bad sign-in link", async ({ page }) => {
  await page.goto("/auth/callback");
  await expect(page).toHaveURL(/\/sign-in\?error=link/);
  await expect(page.getByRole("alert").filter({ hasText: "expired" })).toBeVisible();
});

test("signed-out visitors cannot download exports or images", async ({ request }) => {
  const id = `${"0".repeat(8)}-0000-4000-8000-${"0".repeat(12)}`;
  for (const path of [
    `/app/design-systems/${id}/documentation/export?format=json`,
    `/app/design-systems/${id}/assets/${id}`,
    "/app/example/export?format=json",
    "/app/example/export?format=markdown",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect([401, 404, 400]).toContain(response.status());
    expect(await response.text()).not.toContain("documode.documentation");
  }
});

test("the public site answers 404 for an address nobody published", async ({ page }) => {
  const response = await page.goto("/d/nobody-has-published-this");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This page is not available" })).toBeVisible();
});

test("a malformed public address is not looked up", async ({ page }) => {
  const response = await page.goto("/d/UPPER_case%20and%20spaces");
  expect(response?.status()).toBe(404);
});
