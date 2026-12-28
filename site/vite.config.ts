import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import { picturesOf } from "./scripts/pictures.ts";
import { imageAt } from "./src/sources/images.ts";

type Render = typeof import("./src/render.tsx");

/** While one writes, a page is made anew from the repository each time it is asked for. */
function pages(): Plugin {
  const answer = async (server: ViteDevServer, path: string) => {
    if (path.startsWith("/view/")) {
      const html = readFileSync(new URL("view.html", import.meta.url), "utf8");
      return { type: "text/html", body: await server.transformIndexHtml(path, html) };
    }
    const { render, markdownOf, llmsOf, siteOf } = (await server.ssrLoadModule(
      "/src/render.tsx",
    )) as Render;
    const site = siteOf();
    if (path === "/llms.txt") return { type: "text/plain", body: llmsOf(site) };
    if (path.endsWith(".md")) {
      const page = site.pages.get(path === "/index.md" ? "/" : path.slice(0, -3));
      return page && { type: "text/markdown", body: markdownOf(page, site) };
    }
    const address = path.replace(/(?<=.)\/$/, "");
    const page =
      site.pages.get(address) ?? site.pages.get(address.startsWith("/zh") ? "/zh/lost" : "/lost");
    if (!page) return undefined;
    const html = render(page, site, {
      script: "/src/client.tsx",
      styles: ["/src/style.css"],
      pictures: picturesOf().addresses,
    });
    return { type: "text/html", body: await server.transformIndexHtml(path, html) };
  };
  return {
    name: "livery-site",
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const path = decodeURI((request.url ?? "/").split("?")[0] ?? "/");
        const picture = picturesOf().files.get(path) ?? imageAt.get(path)?.file;
        if (picture) {
          response.setHeader("Content-Type", path.endsWith(".jpg") ? "image/jpeg" : "image/webp");
          response.end(readFileSync(picture));
          return;
        }
        const wanted = /\.(md|txt)$/.test(path) || !/^\/(src|@|node_modules)|\.\w+$/.test(path);
        if (!wanted) return next();
        try {
          const found = await answer(server, path);
          if (!found) return next();
          response.setHeader("Content-Type", `${found.type}; charset=utf-8`);
          response.end(found.body);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), pages()],
  appType: "custom",
  server: { port: 4760, strictPort: true, host: "127.0.0.1" },
  ssr: { noExternal: [/^@openlinkos\//] },
  build: {
    manifest: true,
    // Nothing is written into the CSS or the page: the policy allows files of the site and nothing else. The one
    // exception is the first font, which scripts/build.ts puts into the style sheet of the pages.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1500,
    modulePreload: { polyfill: false },
    rolldownOptions: { input: { client: "src/client.tsx", view: "view.html" } },
  },
});
