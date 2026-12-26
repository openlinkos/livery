import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkCode } from "@openlinkos/livery-cli/check";
import { manifests } from "@openlinkos/livery-pages/manifest";
import { components, moments, tokenRoleNames } from "@openlinkos/livery-spec";
import type { Plugin } from "vite";
import type { Counts } from "../src/counts.ts";

/** How much there is, counted from the packages and the code of the console. */
export function count(root: string): Counts {
  const console = join(root, "pages/src/console");
  const files = globSync("**/*.tsx", { cwd: console });
  // The home page says that all of them pass.
  const wrong = files.flatMap((file) => checkCode(readFileSync(join(console, file), "utf8"), file));
  const [first] = wrong;
  if (first) throw new Error(`the console does not pass livery check: ${first.file} ${first.rule}`);
  const screens = manifests.flatMap(({ screens }) => screens);
  return {
    screens: screens.length,
    pages: new Set(screens.map(({ page }) => page)).size,
    files: files.length,
    components: Object.keys(components).length,
    moments: Object.keys(moments).length,
    roles: tokenRoleNames.length,
  };
}

/** With an ending, for `build/chunks.ts`. */
const id = "\0virtual:counts.js";

/**
 * The numbers for the pages that only say how much there is. The lists themselves are large, and those
 * pages would load them to count them.
 */
export function counts(root: string): Plugin {
  return {
    name: "counts",
    resolveId: { filter: { id: /^virtual:counts$/ }, handler: () => id },
    load: {
      filter: { id: /^\0virtual:counts\.js$/ },
      handler: () => `export const counts = ${JSON.stringify(count(root))};`,
    },
  };
}
