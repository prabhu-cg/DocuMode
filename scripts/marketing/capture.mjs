// Captures the marketing screenshots from the real app, using a made-up sample design system.
//
//   npm run build && npx next start -p 3300      (a production build: no dev overlays in the shots)
//   node --env-file=.env.local scripts/marketing/capture.mjs [http://localhost:3300]
//
// It creates a temporary user and workspace in the Supabase project from .env.local, drives the
// app like a person would, and deletes everything afterwards. Output: public/marketing/*.png and
// src/content/marketing-screens.json (where the highlighted region of each shot is).
import { mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { createClient } from "@supabase/supabase-js";
import { samplePackage } from "../../src/modules/example/sample-package.ts";
import { PREVIEW_HTML } from "./preview-markup.mjs";

const BASE = process.argv[2] ?? "http://localhost:3300";
const W = 1100;
const H = 688; // 16:10, a laptop screen
const run = Math.random().toString(16).slice(2, 8);
const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false },
});
const out = "public/marketing";
mkdirSync(out, { recursive: true });
const tmp = join(tmpdir(), `documode-shots-${run}`);
mkdirSync(tmp, { recursive: true });

const browser = await chromium.launch();
let userId = null;
try {
  // 1. Real preview images for the sample components.
  const drawing = await browser.newPage({
    viewport: { width: 500, height: 300 },
    deviceScaleFactor: 2,
  });
  const previews = {};
  for (const [name, html] of Object.entries(PREVIEW_HTML)) {
    await drawing.setContent(
      `<body style="margin:0;background:#FCFAF3"><div id="x" style="display:inline-block;padding:28px">${html}</div></body>`,
    );
    previews[name] = (await drawing.locator("#x").screenshot()).toString("base64");
  }
  await drawing.close();
  const first = join(tmp, "sample-v1.json");
  const second = join(tmp, "sample-v2.json");
  writeFileSync(first, JSON.stringify(samplePackage({ previews })));
  writeFileSync(second, JSON.stringify(samplePackage({ previews, again: true })));

  // 2. A person signs up and sets things up.
  const email = `e2e-shots-${run}@example.com`;
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) throw created.error;
  userId = created.data.user.id;
  const link = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (link.error) throw link.error;

  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: 2,
    reducedMotion: "reduce", // no half-finished transitions in a still image
  });
  const page = await context.newPage();
  page.on("response", (r) => {
    if (r.status() >= 400) console.log("[http]", r.status(), r.url().slice(0, 140));
  });
  await page.goto(
    `${BASE}/auth/callback?type=magiclink&token_hash=${link.data.properties.hashed_token}`,
  );
  await page.getByLabel("Name your workspace").fill("Design team");
  await page.getByRole("button", { name: "Create workspace" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Sample design system");
  await page
    .getByLabel("Description (optional)")
    .fill("A small made-up design system, used for these screenshots.");
  await page.getByRole("button", { name: "Create design system" }).click();
  await page.waitForURL(/\/import/);
  const base = new URL(page.url()).pathname.replace(/\/import$/, "");

  const upload = async (file) => {
    await page.goto(`${BASE}${base}/import`);
    await page.waitForLoadState("networkidle");
    await page.locator("#import-file").setInputFiles(file);
    await page.waitForURL(/\/import\/[0-9a-f-]{36}$/, { timeout: 60_000 });
    await page.waitForLoadState("networkidle");
  };
  const box = async (locator) => {
    const b = await locator.first().boundingBox();
    if (!b) throw new Error("region not visible");
    const pad = 6;
    return {
      x: Math.max(0, b.x - pad) / W,
      y: Math.max(0, b.y - pad) / H,
      w: Math.min(W, b.width + pad * 2) / W,
      h: Math.min(H, b.height + pad * 2) / H,
    };
  };
  const shots = [];
  const take = async (id, label, alt, focusLocator, focusLabel, chip = "above") => {
    const focus = { ...(await box(focusLocator)), label: focusLabel, chip };
    await page.screenshot({ path: `${out}/screen-${id}.png` });
    shots.push({ id, label, file: `/marketing/screen-${id}.png`, alt, focus });
    console.log("captured", id);
  };

  // READ: the first import is read and shown for review; nothing has changed yet.
  await upload(first);
  await page.evaluate(() => window.scrollTo(0, 0));
  await take(
    "read",
    "Read",
    "DocuMode's import review screen: counts of what was found, what will change, and an Awaiting review status: nothing has been applied yet.",
    page.locator("p").filter({ hasText: "Awaiting review" }).first(),
    "Nothing changes until you confirm",
    "above-right",
  );

  // RECORD: confirmed. The components, with what the file could not say left saying so.
  await page.getByRole("button", { name: "Confirm import" }).click();
  await page.waitForURL(/\/components\?imported=1/);
  await page.waitForLoadState("networkidle");
  const summary = page.locator("summary").filter({ hasText: /^\s*Button/ });
  await summary.click();
  await page.waitForLoadState("networkidle");
  // The preview must really have loaded before it is photographed.
  await page
    .waitForFunction(
      () =>
        document.images.length > 0 &&
        [...document.images].every((i) => i.complete && i.naturalWidth > 0),
      null,
      { timeout: 15_000 },
    )
    .catch(async () => {
      console.log(
        "IMAGES NOT LOADED:",
        JSON.stringify(
          await page.evaluate(() =>
            [...document.images].map((i) => [i.src.slice(-60), i.complete, i.naturalWidth]),
          ),
        ),
      );
    });
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("summary")].find((s) =>
      /^\s*Button/.test(s.textContent),
    );
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150);
  });
  await take(
    "record",
    "Record",
    "The Components screen with the Button component open: its preview, properties, and a plain note that the Figma file gave it no description.",
    page.locator("details", { has: summary }).getByText("The Figma component has no description."),
    "What is missing stays missing",
    "below",
  );

  // WRITE: a person adds what only they know, above the generated blocks.
  await page.goto(`${BASE}${base}/documentation`);
  await page.getByRole("button", { name: "Generate documentation" }).click();
  await page.getByRole("navigation", { name: "Pages" }).waitFor();
  await page
    .getByRole("navigation", { name: "Pages" })
    .getByRole("link", { name: "Button", exact: true })
    .first()
    .click();
  await page.getByRole("heading", { level: 2, name: "Button", exact: true }).waitFor();
  await page.getByLabel("Add a block").selectOption("paragraph");
  await page.getByRole("button", { name: "Add block" }).click();
  await page
    .getByRole("textbox", { name: "Text" })
    .last()
    .fill("The main way to move a task forward. Use one primary button in a view.");
  const count = await page.locator('section[aria-label^="Block "]').count();
  for (let i = count; i > 1; i--)
    await page.getByRole("button", { name: `Move block ${i} up` }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByText("Saved", { exact: true }).waitFor();
  // Let the button settle back from "Saving…" before it is photographed.
  await page.getByRole("button", { name: "Save changes" }).waitFor();
  await page.waitForTimeout(400);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const el = document.querySelector('[aria-label="Page editor"]');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 80);
  });
  await take(
    "write",
    "Write",
    "The documentation editor on the Button page. The first block is a paragraph the person wrote; the blocks below are marked as extracted from the file or as suggestions.",
    page.locator('section[aria-label^="Block 1:"]'),
    "Your words, marked as yours",
    "inside-bottom",
  );

  // IMPORT AGAIN: the file changed. The review shows what, and says writing is never touched.
  await upload(second);
  await page.evaluate(() => {
    const el = [...document.querySelectorAll("h3")].find((h) =>
      /What will change/.test(h.textContent),
    );
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150);
  });
  await take(
    "again",
    "Import again",
    "The review screen after importing a changed file: one component added, changes listed, and a note that written documentation is never changed.",
    page
      .locator('[data-slot="card"]')
      .filter({ has: page.getByRole("heading", { name: "What will change" }) }),
    "Your writing is never changed",
    "inside-bottom",
  );

  writeFileSync(
    "src/content/marketing-screens.json",
    JSON.stringify({ width: W, height: H, steps: shots }, null, 2) + "\n",
  );
} finally {
  await browser.close();
  // Only this run's workspace: it was created by the temporary user.
  if (userId) {
    const mine = await admin.from("workspaces").select("id").eq("created_by", userId);
    for (const { id } of mine.data ?? []) {
      for (const bucket of ["imports", "assets"]) {
        const folders = await admin.storage.from(bucket).list(id);
        for (const folder of folders.data ?? []) {
          const files = await admin.storage.from(bucket).list(`${id}/${folder.name}`);
          await admin.storage
            .from(bucket)
            .remove((files.data ?? []).map((f) => `${id}/${folder.name}/${f.name}`));
        }
      }
      await admin.from("workspaces").delete().eq("id", id);
    }
    await admin.auth.admin.deleteUser(userId);
  }
}
