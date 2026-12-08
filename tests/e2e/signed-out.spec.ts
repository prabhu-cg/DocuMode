import { expect, test } from "@playwright/test";

// None of these send email or write data.

test("sends a visitor from the home page to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/sign-in/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.getByLabel("Email address")).toHaveAttribute("type", "email");
});

for (const path of [
  "/workspaces",
  "/w/someone",
  "/w/someone/members",
  "/w/someone/design-systems/x",
  `/invite/${"a".repeat(43)}`,
]) {
  test(`protects ${path.slice(0, 40)} and remembers where to return`, async ({ page }) => {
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
