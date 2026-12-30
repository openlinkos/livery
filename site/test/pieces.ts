import { createServer, request, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { Page } from "playwright";

/** The end of what is drawn as a whole. A line of text or a row of buttons is only finished with its last one. */
const end = /<\/(?:h[1-6]|p|pre|tr|table|ul|dl|figure|header|nav|details|article|section)>/g;

/** The head of a page with the beginning of its body, and then each part that ends. */
function piecesOf(html: string): string[] {
  const body = html.indexOf("<body");
  const cuts = [...html.matchAll(end)].map((one) => one.index + one[0].length);
  return [0, ...cuts.filter((at) => at > body), html.length].flatMap((at, index, all) => {
    const next = all[index + 1];
    return next === undefined || next === at ? [] : [html.slice(at, next)];
  });
}

/** Two pictures of the page. What has moved in the first is known with the second. */
const twoPictures = () =>
  new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));

/**
 * Stands before the site and gives a page in pieces, each when the browser has drawn the one before. On a slow
 * connection or a busy machine that happens too, but nobody knows at which places.
 */
export async function serveInPieces(origin: string) {
  const coming = new Map<string, (response: ServerResponse) => void>();
  const server = createServer((asked, response) => {
    const take = coming.get(asked.url ?? "");
    if (take && asked.headers["sec-fetch-dest"] === "document") return take(response);
    const passed = request(origin + asked.url, { method: asked.method, headers: asked.headers });
    passed.on("response", (from) => {
      response.writeHead(from.statusCode ?? 502, from.headers);
      from.pipe(response);
    });
    passed.on("error", () => response.destroy());
    asked.pipe(passed);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const own = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    /** `cut` says where the page is cut, and `drawn` is called whenever a piece has been drawn. */
    async open(
      page: Page,
      address: string,
      {
        cut = piecesOf,
        drawn,
      }: { cut?: (html: string) => string[]; drawn?: () => Promise<void> } = {},
    ) {
      const answer = await fetch(origin + address, { headers: { Accept: "text/html" } });
      const pieces = cut(await answer.text());
      const came = new Promise<ServerResponse>((take) => coming.set(address, take));
      const loaded = page.goto(own + address);
      const response = await came;
      coming.delete(address);
      response.writeHead(answer.status, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": answer.headers.get("content-security-policy") ?? "",
      });
      for (const [index, piece] of pieces.entries()) {
        // Nothing is seen of the comment, and it says how far the browser has read.
        const mark = `piece ${index}`;
        response.write(index < pieces.length - 1 ? `${piece}<!--${mark}-->` : piece);
        if (index === pieces.length - 1) break;
        await page.waitForFunction(
          (mark) => {
            let last: Node = document;
            while (last.lastChild) last = last.lastChild;
            return last.nodeValue === mark;
          },
          mark,
          { polling: "raf" },
        );
        await page.evaluate(twoPictures);
        await drawn?.();
      }
      response.end();
      await loaded;
      await page.evaluate(twoPictures);
      await drawn?.();
    },
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
