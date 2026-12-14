import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      // Modules are consumed only through their public index.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/*"],
              message: "Import a module through its public entry point: @/modules/<name>.",
            },
          ],
        },
      ],
      // Imported design-system content is untrusted. See docs/security.md.
      "react/no-danger": "error",
    },
  },
  globalIgnores([
    ".next/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    "coverage/**",
    "figma-plugin/dist/**",
    "public/figma-plugin/**",
  ]),
]);
