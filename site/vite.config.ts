import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Rolldown } from "vite";
import { codeSplitting, withoutHelpers } from "./build/chunks.ts";
import { used, writeStills } from "./build/stills.ts";
import { counts } from "./plugins/counts.ts";
import { documents } from "./plugins/documents.ts";
import { examples } from "./plugins/examples.ts";
import { pages } from "./plugins/pages.ts";
import { stamp } from "./plugins/stamp.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const site = fileURLToPath(new URL(".", import.meta.url));

/** The headers that are the same on every answer of the server. */
const headers = Object.fromEntries(
  [
    ...readFileSync(new URL("server/nginx.conf", import.meta.url), "utf8").matchAll(
      /^ *add_header (\S+) "([^"$]+)" always;$/gm,
    ),
  ].map(([, name, value]) => [name, value]),
);

export default defineConfig({
  plugins: [
    react(),
    documents(root, [
      ...globSync("docs/{components,spec}/*.md", { cwd: root }),
      "site/src/content/agents.en.md",
      "site/src/content/agents.zh-CN.md",
    ]),
    examples(site),
    counts(root),
    stamp(),
    pages(),
    used(),
    withoutHelpers(),
  ],
  environments: {
    client: {
      build: {
        rolldownOptions: {
          input: { app: `${site}index.html`, asleep: `${site}src/delivery/asleep.ts` },
          output: { codeSplitting },
        },
      },
    },
    // Renders the pages while the site is built, and is not part of it.
    ssr: {
      resolve: {
        noExternal: true,
        external: ["react", "react-dom", "react/jsx-runtime", "react-dom/static"],
      },
      build: {
        ssr: true,
        write: false,
        emitAssets: true,
        cssMinify: true,
        rolldownOptions: {
          input: `${site}src/delivery/server.tsx`,
          output: { format: "cjs", codeSplitting: false },
        },
      },
    },
  },
  builder: {
    async buildApp({ build, environments: { client, ssr }, config }) {
      if (!client || !ssr) throw new Error("there is nothing to build");
      const made = (await build(client)) as Rolldown.RolldownOutput;
      const server = (await build(ssr)) as Rolldown.RolldownOutput;
      await writeStills({
        client: made.output,
        server: server.output,
        dist: resolve(config.root, client.config.build.outDir),
      });
    },
  },
  build: {
    // As a file, because the policy allows no address that holds its content.
    assetsInlineLimit: 0,
    // One sheet, see build/stills.ts.
    cssCodeSplit: false,
    // Every browser that has what the styles need has this too.
    modulePreload: { polyfill: false },
    // The engine of the terminal, which is only loaded with one.
    chunkSizeWarningLimit: 500,
  },
  // The built site runs under the policy that Livery promises to work under. The development server
  // cannot: it replaces style sheets in place.
  preview: { headers },
});
