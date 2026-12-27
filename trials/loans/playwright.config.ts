import { defineConfig, devices } from "@playwright/test";

const origin = `http://localhost:${process.env.PORT ?? 4173}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: origin,
    ...devices["Desktop Chrome"],
    viewport: { width: 1440, height: 900 },
  },
  projects: [{ name: "chromium" }],
  webServer: {
    command: "pnpm build && pnpm preview",
    url: origin,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
