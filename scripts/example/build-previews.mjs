// Draws the preview images for the example design system (public/example/previews/*.png).
// They are pictures of small, made-up components, drawn from the same markup the marketing
// screenshots use. Run again only if those drawings change:  node scripts/example/build-previews.mjs
import { chromium } from "playwright-core";
import { PREVIEW_HTML } from "../marketing/preview-markup.mjs";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 500, height: 300 }, deviceScaleFactor: 2 });
for (const [name, html] of Object.entries(PREVIEW_HTML)) {
  await page.setContent(
    `<body style="margin:0;background:#FCFAF3"><div id="x" style="display:inline-block;padding:28px">${html}</div></body>`,
  );
  await page.locator("#x").screenshot({ path: `public/example/previews/${name}.png` });
  console.log("drew", name);
}
await browser.close();
