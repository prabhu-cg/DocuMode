// Bundles the Figma plugin into figma-plugin/dist. Figma loads one script file, so the
// extraction logic and the bridge are bundled together. The output is committed, so people who
// only want to use the plugin do not need to build it.
import { cpSync, copyFileSync, mkdirSync, rmSync } from "node:fs";
import { rolldown } from "rolldown";

mkdirSync("figma-plugin/dist", { recursive: true });
const bundle = await rolldown({
  input: "figma-plugin/src/code.ts",
  transform: { target: "es2017" },
  logLevel: "warn",
});
await bundle.write({ file: "figma-plugin/dist/code.js", format: "iife", minify: false });
copyFileSync("figma-plugin/src/ui.html", "figma-plugin/dist/ui.html");
// Served by the app so people can download the plugin without the source tree.
rmSync("public/figma-plugin", { recursive: true, force: true });
mkdirSync("public/figma-plugin", { recursive: true });
copyFileSync("figma-plugin/manifest.json", "public/figma-plugin/manifest.json");
cpSync("figma-plugin/dist", "public/figma-plugin/dist", { recursive: true });
console.log("Built figma-plugin/dist and public/figma-plugin");
