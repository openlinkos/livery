import { defineConfig } from "vitest/config";

const shared = { testTimeout: 30_000, hookTimeout: 60_000 };

export default defineConfig({
  test: {
    projects: [
      {
        // The styles in the built preview, in Chromium, and the files of the repository.
        test: { ...shared, name: "repository", include: ["test/**/*.test.ts"] },
      },
      {
        // The built site: from this machine, or from the address in LIVERY_SITE.
        test: { ...shared, name: "site", include: ["site/test/**/*.test.ts"] },
      },
    ],
  },
});
