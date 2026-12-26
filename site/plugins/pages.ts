import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Plugin } from "vite";

/** The language of a page, as `server/nginx.conf` chooses it. */
function languageOf({ searchParams }: URL, cookie = "", accepted = ""): string {
  const asked = searchParams.get("language");
  if (asked === "zh-CN" || asked === "en") return asked;
  const said = ["style", "mode", "density", "language", "direction", "motion"];
  if (said.some((key) => searchParams.has(key))) return "en";
  const [, kept = accepted] = /livery_language=([\w-]+)/.exec(cookie) ?? [];
  return kept.startsWith("zh") ? "zh-CN" : "en";
}

/** Finds the pages for `vite preview` where nginx finds them, so that one can try the build without it. */
export function pages(): Plugin {
  return {
    name: "pages",
    configurePreviewServer({ config, middlewares }) {
      const dist = join(config.root, config.build.outDir);
      middlewares.use(({ url = "", headers }, answer, next) => {
        const address = new URL(url, "http://localhost");
        const path = address.pathname.replace(/(.)\/$/, "$1");
        // The names of screens have a dot as well: /pages/console/machines.failed
        const folder = join(dist, languageOf(address, headers.cookie, headers["accept-language"]));
        // A text is there in each language, or as it was written.
        if (path.endsWith(".md") && existsSync(join(folder, path))) {
          answer.writeHead(200, {
            ...config.preview.headers,
            "Content-Type": "text/markdown; charset=utf-8",
          });
          return answer.end(readFileSync(join(folder, path)));
        }
        if (/\.\w+$/.test(path) && !/^(\/still)?\/pages\//.test(path)) return next();
        const file = join(folder, `${path === "/" ? "index" : path}.html`);
        const isThere = existsSync(file);
        if (!isThere && path.startsWith("/styles/")) {
          answer.writeHead(302, { Location: "/styles" });
          return answer.end();
        }
        answer.writeHead(isThere ? 200 : 404, {
          ...config.preview.headers,
          "Content-Type": "text/html; charset=utf-8",
        });
        answer.end(readFileSync(isThere ? file : join(folder, "lost.html")));
      });
    },
  };
}
