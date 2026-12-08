import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";

// Writes real rows and deletes them. Rate limits apply: more than a few runs an hour will fail.
const run = crypto.randomUUID().slice(0, 8);
const email = `e2e-${run}@example.com`;
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false } },
);
const rows = async (table: "waitlist_entries" | "contact_messages") => {
  const { data, error } = await admin.from(table).select("*").eq("email", email);
  if (error) throw error;
  return data;
};

test.afterAll(async () => {
  await admin.from("waitlist_entries").delete().eq("email", email);
  await admin.from("contact_messages").delete().eq("email", email);
});

test("stores a waitlist address once, and says so only when it is stored", async ({ page }) => {
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.goto("/");
    const form = page.locator("#waitlist");
    await form.getByLabel("Email address").fill(email.toUpperCase());
    await form.getByRole("button", { name: "Join the waitlist" }).click();
    await expect(form.getByRole("status")).toContainText("You are on the waitlist");
  }
  expect(await rows("waitlist_entries")).toMatchObject([{ email, source: "home" }]);
});

test("stores a contact message once and recognises a repeat", async ({ page }) => {
  const send = async () => {
    await page.goto("/contact");
    await page.getByLabel("Name").fill("Live test");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Topic").selectOption("integrations");
    await page.getByLabel("Message").fill(`Automated live test ${run}. Please ignore.`);
    await page.getByRole("button", { name: "Send message" }).click();
  };
  await send();
  await expect(page.getByRole("status")).toContainText("Message received");
  await send();
  await expect(page.getByRole("status")).toContainText("already have this message");
  expect(await rows("contact_messages")).toMatchObject([{ topic: "integrations" }]);
});

test("refuses a filled honeypot and keeps what was typed", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name").fill("Bot");
  await page.getByLabel("Email address").fill(`bot-${email}`);
  await page.getByLabel("Message").fill("This one filled the hidden field.");
  await page.locator('input[name="company_website"]').fill("spam", { force: true });
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "automated" })).toBeVisible();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.getByLabel("Message")).toHaveValue("This one filled the hidden field.");
  const { data } = await admin.from("contact_messages").select("id").eq("email", `bot-${email}`);
  expect(data).toEqual([]);
});
