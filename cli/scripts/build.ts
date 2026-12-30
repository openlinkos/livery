import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { contentOfRepository, madeOf } from "../src/content.ts";

/**
 * Puts the whole command into one file, dist/livery.mjs, with everything that it brings along. Only what Node
 * has itself is left out. The file is not made smaller: whoever runs it can read it first.
 */
const root = fileURLToPath(new URL("..", import.meta.url));
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
const content = await contentOfRepository();

/**
 * The time of the last commit that changed something the command is made of, so that a command in a project can tell
 * whether the one on the site is newer. A commit that changes something else leaves the file as it is, to the byte.
 * On main it is the time at which the change came there. Without Git the command never says that there is a newer one.
 */
const { stdout } = spawnSync(
  "git",
  ["log", "-1", "--first-parent", "--format=%ct", "--", ...madeOf],
  { cwd: fileURLToPath(new URL("../..", import.meta.url)), encoding: "utf8" },
);
if (Number(stdout) > 0) content.changed = new Date(Number(stdout) * 1000).toISOString();

await build({
  root,
  configFile: false,
  logLevel: "warn",
  plugins: [
    {
      name: "livery-content",
      load(id) {
        if (!id.split("?")[0]?.endsWith("/src/content.ts")) return null;
        return `export const isBuilt = true;\nexport const content = ${JSON.stringify(content, null, 1)};\n`;
      },
    },
  ],
  build: {
    ssr: "src/main.ts",
    outDir: "dist",
    target: "node22",
    minify: false,
    rollupOptions: {
      output: {
        entryFileNames: "livery.mjs",
        codeSplitting: false,
        banner: `#!/usr/bin/env node\n// livery ${content.version}${content.changed ? ` of ${content.changed}` : ""}, https://github.com/openlinkos/livery. MIT licence.\n/* eslint-disable */`,
      },
    },
  },
  ssr: { noExternal: true, target: "node" },
});
