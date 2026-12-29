import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join } from "node:path";

const files = {
  "src/data/boats.js": `export const boats = [
  { name: "Tern", crew: 4, berth: "East quay" },
  { name: "Petrel", crew: 7, berth: "West quay" },
];
`,
  // A list of the style, which says how something is drawn.
  "src/ledger/tones.js": `export const tones = [
  { tone: "Calm", sign: "o" },
  { tone: "Loud", sign: "x" },
];
`,
  "src/app.js": `import { boats } from "./data/boats.js";
import { tones } from "./ledger/tones.js";
document.querySelector("main").innerHTML = "<h1>Boats</h1><ul>" + boats.map((one) => "<li>" + one.name + " with " + one.crew + "</li>").join("") + "</ul><p>" + tones.map((one) => one.tone).join(", ") + "</p>";
`,
};

/**
 * An application that has its data in a module of the source, below this base, from a server that sends each file by
 * itself. No page shows the berth.
 */
export async function harbour<Result>(
  root: string,
  base: string,
  work: (url: string) => Promise<Result>,
) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const path = pathname.startsWith(`${base}/`) ? pathname.slice(base.length + 1) : undefined;
    const say = (status: number, type: string, text: string) =>
      response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" }).end(text);
    if (path !== undefined && path in files)
      return say(200, "text/javascript", readFileSync(join(root, path), "utf8"));
    if (path !== "" && pathname !== base) return say(404, "text/plain", "There is no such file");
    return say(
      200,
      "text/html",
      `<!doctype html><html lang="en"><title>Harbour</title><main></main><script type="module" src="${base}/src/app.js"></script></html>`,
    );
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}${base}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
