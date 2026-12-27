import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { contentOfRepository } from "../src/content.ts";

/**
 * Puts the whole command into one file, dist/livery.mjs, with everything that it brings along. Only what Node
 * has itself is left out. The file is not made smaller: whoever runs it can read it first.
 */
const root = fileURLToPath(new URL("..", import.meta.url));
rmSync(new URL("../dist", import.meta.url), { recursive: true, force: true });
const content = await contentOfRepository();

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
        banner: `#!/usr/bin/env node\n// livery ${content.version}, https://github.com/openlinkos/livery. MIT licence.\n/* eslint-disable */`,
      },
    },
  },
  ssr: { noExternal: true, target: "node" },
});
