import { globSync, readFileSync } from "node:fs";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, type TestProjectInlineConfiguration } from "vitest/config";

/**
 * The libraries that the packages import, for Vite to prepare before the first test. One that it
 * finds during a run makes the page reload in the middle of it.
 */
const libraries = ["packages/livery", "packages/spec", "packages/conformance", "pages"].flatMap(
  (folder) => {
    const manifest = JSON.parse(readFileSync(`${folder}/package.json`, "utf8"));
    const names = globSync(`${folder}/{src,test}/**/*.{ts,tsx}`)
      .flatMap((file) => [
        ...readFileSync(file, "utf8").matchAll(/^(?!import type).*from "([^".].*)";$/gm),
      ])
      .map(([, name = ""]) => name)
      .filter((name) => !/^(node:|vitest(\/|$)|@openlinkos\/)/.test(name));
    return [...new Set(names)].map((name) => `${manifest.name} > ${name}`);
  },
);

/**
 * Most tests wait for the next picture again and again. In CI, where nothing else runs, the browser
 * draws it at once. Elsewhere it draws 60 times a second: the one process that draws for all pages
 * can end for want of memory, and without that limit no open page gets a picture again after it.
 */
const pace = process.env.CI ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : [];

/** Tests that run in Chromium. `alone` is for what measures how long something takes. */
const inBrowser = (name: string, include: string[], { alone = false } = {}) =>
  ({
    optimizeDeps: { include: libraries },
    test: {
      name,
      // What is measured has the machine for itself, after everything else.
      ...(alone && { sequence: { groupOrder: 2 } }),
      // Files share a browser. Now and then a command goes to the frame of the last one, or to none.
      retry: { count: 2, condition: /Frame was detached|Cannot find "vitest-iframe"/ },
      include,
      ...(!alone && { exclude: [speed] }),
      browser: {
        enabled: true,
        headless: true,
        // One press or key that never comes about. A whole check may take longer on a busy machine.
        provider: playwright({ actionTimeout: 30_000, launchOptions: { args: alone ? [] : pace } }),
        instances: [{ browser: "chromium" as const }],
        viewport: { width: 1280, height: 800 },
        screenshotFailures: false,
      },
    },
  }) satisfies TestProjectInlineConfiguration;

const speed = "packages/livery/test/speed.browser.test.tsx";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          include: ["{packages/*,pages}/test/**/*.test.{ts,tsx}"],
          exclude: ["**/*.browser.test.*"],
        },
      },
      {
        test: {
          name: "site",
          include: ["site/test/**/*.test.ts"],
          // Whole pages next to thousands of small tests are too much for most machines.
          sequence: { groupOrder: 1 },
          // Whole pages, several at a time, on a machine with two cores.
          testTimeout: 60_000,
          maxConcurrency: 3,
          expect: { poll: { timeout: 10_000 } },
        },
      },
      inBrowser("browser", ["{packages/*,pages}/test/**/*.browser.test.{ts,tsx}"]),
      inBrowser("speed", [speed], { alone: true }),
      // On their own, because a style that is still a candidate may fail: `pnpm test:styles`.
      inBrowser("styles", ["styles/*/test/**/*.browser.test.{ts,tsx}"]),
    ],
  },
});
