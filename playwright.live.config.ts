import { defineConfig, devices } from "@playwright/test";

// Runs against the REAL Supabase project in .env.local. It creates temporary users and data
// and removes them afterwards (audit events remain: the log is append-only).
process.loadEnvFile(".env.local");

const PORT = 3200;

export default defineConfig({
  testDir: "tests/live",
  workers: 1,
  timeout: 120_000,
  // Real network round trips to a hosted project: imports chain several of them.
  expect: { timeout: 20_000 },
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, ...devices["Desktop Chrome"] },
  webServer: {
    command: `npm run build && npm run start -- --port ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    timeout: 180_000,
  },
});
