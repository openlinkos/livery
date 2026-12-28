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
  ".mjs": "text/javascript; charset=utf-8",
};
/** A version of the command or of a style that was released, and the files whose name changes with them. */
const lasting = /^\/assets\/|^\/v\/(\S+-)?\d+\.\d+\.\d+(\.tgz|\/livery\.mjs)$/;

/** With `trial` the texts name this server and not the published site, to try what an agent is told to do. */
export async function serveSite(port = 0, { trial = false } = {}) {
  let own = "";
  const forTrial = (text: string) =>
    text
      .replaceAll("https://livery.openlinkos.com", own)
      .replace(/^(node livery\.mjs use \S+)$/gm, `$1 --from ${own}`);
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? "/", "http://site");
    const path = decodeURI(url.pathname);
    const say = (status: number, more: Record<string, string>, body: string | Buffer = "") => {
      const all = {
        ...Object.fromEntries(headers),
        "Content-Security-Policy": path.startsWith("/view/") ? policies.view : policies.page,
        "Cache-Control":
          lasting.test(path) && status === 200 ? "public, max-age=31536000, immutable" : "no-cache",
        ...(hidden && { "X-Robots-Tag": "noindex, nofollow" }),
        ...more,
      };
      response.writeHead(status, all).end(request.method === "HEAD" ? "" : body);
    };
    const accepts = String(request.headers["accept-encoding"] ?? "");
    const send = (status: number, file: string, vary = "Accept-Encoding") => {
      const full = join(dist, file);
      const type = types[extname(file)] ?? "application/octet-stream";
      if (trial && /\.(md|txt)$/.test(file)) {
        const text = forTrial(readFileSync(full, "utf8"));
        return say(status, { "Content-Type": type, Vary: vary }, text);
      }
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
          Vary: vary,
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
    const [moved, before = "", ending = ""] = /^(\/zh)?\/spec\/contribute(\.md)?$/.exec(path) ?? [];
    if (moved) return say(301, { Location: `${before}/contribute${ending}${url.search}` });
    if (path.startsWith("/view/")) {
      const own = `/view/${path.split("/")[2]}.html`;
      return send(200, has(own) ? own : "/view.html");
    }
    if (path === "/") {
      const { referer = "", host = "" } = request.headers;
      const here = referer.replace(/^https?:\/\//, "").startsWith(`${host}/`);
      if (!here && /^zh/i.test(request.headers["accept-language"] ?? ""))
        return say(302, { Location: `/zh${url.search}`, Vary: "Accept-Language, Referer" });
      return send(200, "/index.html", "Accept-Encoding, Accept-Language, Referer");
    }
    if (/\.\w+$/.test(path)) return has(path) ? send(200, path) : lost();
    const page = path.replace(/\/$/, "");
    if (/\/lost\/?$/.test(path)) return lost();
    const vary = /^\/[a-z0-9-]+$/.test(page)
      ? "Accept, Accept-Encoding, Accept-Language"
      : "Accept-Encoding";
    if (has(`${page}.html`)) return send(200, `${page}.html`, vary);
    // Only the short page of a style is there as text alone.
    if (!has(`${page}.md`)) return lost();
    const { accept = "", "accept-language": language = "" } = request.headers;
    if (/text\/markdown/i.test(accept) || !/text\/html/i.test(accept))
      return send(200, `${page}.md`, vary);
    const styles = /^zh/i.test(language) ? "/zh/styles" : "/styles";
    say(302, { Location: `${styles}${page}${url.search}`, Vary: vary });
  });
  await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
  own = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    origin: own,
    close: () =>
      new Promise<void>((done) => {
        server.closeAllConnections();
        server.close(() => done());
      }),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const trial = process.argv.includes("--trial");
  const { origin } = await serveSite(Number(process.env.PORT ?? 4761), { trial });
  console.log(`The built site is on ${origin}`);
}
