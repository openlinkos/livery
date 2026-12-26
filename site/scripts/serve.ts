import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Serves the built site on this machine by the rules of server/nginx.conf: the same headers, taken from that
 * file, and the same way from an address to a file. test/server.test.ts holds both to the same answers.
 */
const dist = fileURLToPath(new URL("../dist", import.meta.url));
const conf = readFileSync(new URL("../server/nginx.conf", import.meta.url), "utf8");

const headers = [...conf.matchAll(/^ {2}add_header (\S+) "([^"]+)" always;/gm)].map(
  ([, name = "", value = ""]) => [name, value] as const,
);
const policies = Object.fromEntries(
  [...conf.matchAll(/^ {2}(default|"~\^\/view\/") "(default-src [^"]+)";/gm)].map(
    ([, of = "", value = ""]) => [of === "default" ? "page" : "view", value],
  ),
) as Record<"page" | "view", string>;
const hidden = /map \$host \$hidden \{\s*default 1;/.test(conf);

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};

export async function serveSite(port = 0) {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://site");
    const path = decodeURI(url.pathname);
    const say = (status: number, more: Record<string, string>, body: string | Buffer = "") => {
      const all = {
        ...Object.fromEntries(headers),
        "Content-Security-Policy": path.startsWith("/view/") ? policies.view : policies.page,
        "Cache-Control":
          path.startsWith("/assets/") && status === 200
            ? "public, max-age=31536000, immutable"
            : "no-cache",
        ...(hidden && { "X-Robots-Tag": "noindex, nofollow" }),
        ...more,
      };
      response.writeHead(status, all).end(request.method === "HEAD" ? "" : body);
    };
    const accepts = String(request.headers["accept-encoding"] ?? "");
    const send = (status: number, file: string) => {
      const full = join(dist, file);
      const type = types[extname(file)] ?? "application/octet-stream";
      const [ending, encoding] = /\bbr\b/.test(accepts)
        ? [".br", "br"]
        : /\bgzip\b/.test(accepts)
          ? [".gz", "gzip"]
          : ["", ""];
      const packed = ending !== "" && existsSync(full + ending);
      say(
        status,
        {
          "Content-Type": type,
          Vary: path === "/" ? "Accept-Encoding, Accept-Language, Referer" : "Accept-Encoding",
          ...(packed && { "Content-Encoding": encoding }),
        },
        readFileSync(packed ? full + ending : full),
      );
    };
    const has = (file: string) =>
      existsSync(join(dist, file)) && statSync(join(dist, file)).isFile();
    const lost = () => send(404, /^\/zh(\/|$)/.test(path) ? "/zh/lost.html" : "/lost.html");

    if (path === "/healthz") return say(200, { "Content-Type": "text/plain" }, "ok\n");
    if (path === "/robots.txt")
      return say(
        200,
        { "Content-Type": "text/plain" },
        `User-agent: *\n${hidden ? "Disallow" : "Allow"}: /\n`,
      );
    if (path.startsWith("/view/")) return send(200, "/view.html");
    if (path === "/") {
      const { referer = "", host = "" } = request.headers;
      const here = referer.replace(/^https?:\/\//, "").startsWith(`${host}/`);
      if (!here && /^zh/i.test(request.headers["accept-language"] ?? ""))
        return say(302, { Location: `/zh${url.search}`, Vary: "Accept-Language, Referer" });
      return send(200, "/index.html");
    }
    if (/\.\w+$/.test(path)) return has(path) ? send(200, path) : lost();
    const page = `${path.replace(/\/$/, "")}.html`;
    if (/\/lost\/?$/.test(path) || !has(page)) return lost();
    send(200, page);
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  return {
    origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { origin } = await serveSite(Number(process.env.PORT ?? 4761));
  console.log(`The built site is on ${origin}`);
}
