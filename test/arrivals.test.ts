import { createServer, type OutgoingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Browser } from "playwright";
import { afterAll, beforeAll, expect, it } from "vitest";
import { measuredOf } from "../cli/src/arrivals.ts";
import { openBrowser } from "../cli/src/browser.ts";
import { open } from "../cli/src/visit.ts";

/** What a server sends for each address: a status, headers and a body. Nothing for one that it never answers. */
type Answer = [status: number, headers?: OutgoingHttpHeaders, body?: string];
const html = { "Content-Type": "text/html" };
const font = { "Content-Type": "font/woff2" };
const files: Record<string, Answer | undefined> = {
  "/none.woff2": [404],
  "/broken.woff2": [500],
  "/page.woff2": [200, html, "<!doctype html><title>Yard</title>"],
  "/empty.woff2": [200, font],
  "/moved.woff2": [302, { Location: "/sign-in" }],
  "/sign-in": [200, html, "<!doctype html><title>Sign in</title>"],
  "/silent.woff2": undefined,
  "/page.css": [200, html, "<!doctype html><title>Yard</title>"],
  // A script can be sent with the wrong type, and runs all the same.
  "/right.js": [200, html, "document.title = 'Yard'"],
};
const faceOf = (src: string, family = "Geist") =>
  `<style>@font-face { font-family: "${family}"; src: ${src}; } h1 { font-family: "${family}", serif; }</style>`;

let browser: Browser;
let server: Server;
let at = "";
let page: Answer = [200];

beforeAll(async () => {
  browser = await openBrowser(process.cwd());
  server = createServer((request, response) => {
    const path = request.url ?? "/";
    const answer = path in files ? files[path] : path === "/" ? page : ([404] as Answer);
    if (answer) response.writeHead(answer[0], answer[1]).end(answer[2]);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(async () => {
  await browser.close();
  server.closeAllConnections();
  server.close();
});

const missingOn = async (body: string, headers: OutgoingHttpHeaders = {}) => {
  page = [200, { ...html, ...headers }, `<!doctype html>${body}<h1>Twelve metres of rope</h1>`];
  const opened = await open(browser, at);
  try {
    return (await opened.missing(["Geist"])).map((one) => ({ ...one, said: measuredOf(one) }));
  } finally {
    await opened.close();
  }
};

it.each([
  ["the server does not know", "/none.woff2", "/none.woff2 got 404", /`\.js` and `\.css` only/],
  ["breaks the server", "/broken.woff2", "/broken.woff2 got 500", /`\.js` and `\.css` only/],
  [
    "is answered with a page",
    "/page.woff2",
    "/page.woff2 got 200 with a page in place of the file",
    /`\.js` and `\.css` only/,
  ],
  [
    "leads to signing in",
    "/moved.woff2",
    "/moved.woff2 got 200 with a page in place of the file",
    /`\.js` and `\.css` only/,
  ],
  [
    "is empty",
    "/empty.woff2",
    "/empty.woff2 got something that the browser cannot read as a font",
    /It is empty/,
  ],
])("names a font of the style that %s", async (_, address, said, hint) => {
  const found = await missingOn(faceOf(`url("${address}") format("woff2")`));
  expect(found).toEqual([
    expect.objectContaining({ rule: "font-missing", what: ["Geist"], files: [address], said }),
  ]);
  expect(found[0]?.hint).toMatch(hint);
});

it("names a font that the policy of the page forbids", async () => {
  const found = await missingOn(faceOf('url("/none.woff2")'), {
    "Content-Security-Policy": "font-src 'none'",
  });
  expect(found.map((one) => one.said)).toEqual([
    "/none.woff2 got nothing: the Content-Security-Policy of the page forbids it",
  ]);
  expect(found[0]?.hint).toContain("`font-src`");
});

it("names a font on another server that does not let this page have it", async () => {
  const other = `${at.replace("127.0.0.1", "localhost")}/empty.woff2`;
  const found = await missingOn(faceOf(`url("${other}")`));
  expect(found.map((one) => one.files)).toEqual([[other]]);
  expect(found[0]?.hint).toContain("`Access-Control-Allow-Origin`");
});

it("names a font that never comes, after it has waited", async () => {
  // Asked for after the page has come, because a page is not there before its fonts are.
  const late = faceOf('url("/silent.woff2")').replace(/<\/?style>/g, "");
  const found = await missingOn(
    `<script>setTimeout(() => { const own = document.createElement("style"); own.textContent = ${JSON.stringify(late)}; document.head.append(own); }, 100)</script>`,
  );
  expect(found.map((one) => one.said)).toEqual(["/silent.woff2 got no answer"]);
}, 60_000);

it("takes a font of the project itself for a file and not for one of the style", async () => {
  const found = await missingOn(faceOf('url("/none.woff2")', "Brand"));
  expect(found).toEqual([
    expect.objectContaining({ rule: "file-missing", what: ["font"], files: ["/none.woff2"] }),
  ]);
});

it("names a style sheet for which a page comes, and no script that runs", async () => {
  const found = await missingOn(
    '<link rel="stylesheet" href="/page.css"><script src="/right.js"></script>',
  );
  expect(found.map((one) => [one.rule, one.said])).toEqual([
    ["file-missing", "/page.css got 200 with a page in place of the file"],
  ]);
});

it("counts only what the page asks for that stands there at last", async () => {
  // A server for development answers with an error, and loads the page anew when it is ready.
  const found = await missingOn(
    `<script>if (!location.hash) { document.write('<script src="/none.js"></' + 'script>'); addEventListener("load", () => { location.hash = "again"; location.reload(); }); }</script>`,
  );
  expect(found).toEqual([]);
});
