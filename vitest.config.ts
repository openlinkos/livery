import { defineConfig } from "vitest/config";

const shared = {
  testTimeout: 30_000,
  hookTimeout: 60_000,
  env: {
    // After a commit Git tidies up its folder in the background. A test that copies, reads or removes the project then
    // finds files that are gone a moment later.
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "maintenance.auto",
    GIT_CONFIG_VALUE_0: "false",
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        // The styles in the built preview, in Chromium, and the files of the repository.
        test: {
          ...shared,
          name: "repository",
          // As long as the other waits of these tests. How fast something is belongs to the project "speed".
          expect: { poll: { timeout: 5_000 } },
          include: ["test/**/*.test.ts", "trials/*.test.ts"],
          exclude: ["test/press.test.ts", "test/progress.test.ts"],
        },
      },
      {
        // What `pnpm progress` says. It runs tests of its own and needs the whole machine, so it comes after the others.
        test: {
          ...shared,
          name: "progress",
          include: ["test/progress.test.ts"],
          sequence: { groupOrder: 1 },
        },
      },
      {
        // Presses everything in the example application of each style. It takes some minutes.
        test: { ...shared, name: "press", include: ["test/press.test.ts"] },
      },
      {
        // The built site: from this machine, or from the address in LIVERY_SITE.
        test: {
          ...shared,
          name: "site",
          include: ["site/test/**/*.test.ts"],
          exclude: ["site/test/speed.test.ts"],
        },
      },
      {
        // What a visitor of the site waits for. It is measured alone, after the other tests.
        test: {
          ...shared,
          name: "speed",
          include: ["site/test/speed.test.ts"],
          sequence: { groupOrder: 2 },
        },
      },
    ],
  },
});
