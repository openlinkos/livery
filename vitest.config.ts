import { defineConfig } from "vitest/config";

/** The tests go through the built preview in Chromium, and through the files of the repository. */
export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
