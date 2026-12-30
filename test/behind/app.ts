import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join } from "node:path";

/** What the interface has lost: the choice of pumps, the file of a report, a field that every pump had, a page. */
export type Lost = "picker" | "file" | "field" | "help";

export interface Data {
  pumps: { id: string; name: string; manual: string; litres: number }[];
  crews: { id: string; name: string }[];
  reports: { id: string; name: string }[];
}
const dataOf = (
  pumps: [string, string][],
  crews: [string, string][],
  reports: [string, string][],
): Data => ({
  pumps: pumps.map(([id, name], at) => ({
    id,
    name,
    manual: `https://manuals.example/${name.split(" ")[0]?.toLowerCase()}`,
    litres: 40 + at * 15,
  })),
  crews: crews.map(([id, name]) => ({ id, name })),
  reports: reports.map(([id, name]) => ({ id, name })),
});
/** The data that was there when the record was made. */
export const first = dataOf(
  [
    ["p-101", "North pump"],
    ["p-102", "South pump"],
    ["p-103", "Quay pump"],
    ["p-104", "Mole pump"],
  ],
  [
    ["east", "East crew"],
    ["west", "West crew"],
  ],
  [["autumn", "Week 40"]],
);
/** Other data for the same application. Only one pump is in both. */
export const second = dataOf(
  [
    ["p-301", "Harbour pump"],
    ["p-302", "Lock pump"],
    ["p-104", "Mole pump"],
  ],
  [["night", "Night crew"]],
  [
    ["winter", "Week 1"],
    ["spring", "Week 14"],
  ],
);

const script = `
import { lost, isNew } from "/src/look.js";
const has = (one) => !lost.includes(one);
const at = location.pathname;
const page = document.querySelector("main");
const ask = async (path) => (await fetch(path, { headers: { authorization: "Bearer of-a-visitor" } })).json();
const send = (method, path, body) => fetch(path, { method, body: JSON.stringify(body) }).then(() => {}, () => {});
const field = (label, name, more = 'type="text" required') => \`<p><label>\${label} <input name="\${name}" \${more}></label></p>\`;
const listen = (work) => page.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  work(Object.fromEntries(new FormData(event.target)));
});
document.querySelector("nav").innerHTML = '<a href="/">Pumps</a> <a href="/rounds">Rounds</a> <a href="/crews">Crews</a>' + (has("help") ? ' <a href="/help">Help</a>' : "");
if (at === "/") {
  const { pumps } = await ask("/api/pumps");
  page.innerHTML = "<h1>Pumps</h1><table><thead><tr><th>Pump</th><th>Litres</th></tr></thead><tbody>" + pumps.map((one) => \`<tr><td><a href="/pumps/\${one.id}">\${one.name}</a></td><td>\${one.litres} l</td></tr>\`).join("") + "</tbody></table>";
} else if (at.startsWith("/pumps/")) {
  const { pumps } = await ask("/api/pumps");
  const pump = pumps.find((one) => at.endsWith("/" + one.id));
  page.innerHTML = pump ? \`<h1>\${pump.name}</h1><p>\${pump.litres} l</p><p><a href="\${pump.manual}">Manual</a></p>\` : "<h1>There is no such pump</h1>";
} else if (at === "/rounds") {
  const [{ pumps }, reports] = await Promise.all([ask("/api/pumps"), ask("/api/reports?of=rounds")]);
  page.innerHTML = '<h1>Rounds</h1><section><h2>Add round</h2><form>' + field("Note", "note") + (has("picker") ? pumps.map((one) => field(one.name + " " + one.id, one.id, 'type="checkbox"')).join("") : "") + \`<button>\${isNew ? "Save round" : "Add round"}</button></form></section><ul>\` + reports.map((one) => \`<li>\${one.name} \${has("file") ? \`<a download href="/files/\${one.id}/print">File</a>\` : ""}</li>\`).join("") + "</ul>";
  listen((body) => send("POST", "/api/rounds", { note: body.note }));
} else if (at === "/crews") {
  const { data } = await ask("/api/crews");
  // One crew at a time, as an application has it that shows the first and lets somebody choose another.
  const [crew] = data.items;
  page.innerHTML = \`<h1>Crews</h1><section><h2>Edit \${crew.name}</h2><form>\` + field("Lead", "lead") + (has("field") ? field("Channel", "channel") : "") + "<button>Save</button></form></section>";
  listen((body) => send("PUT", "/api/crews/" + crew.id, body));
} else if (at === "/help") page.innerHTML = "<h1>Help</h1><p>Call the station.</p>";
else page.innerHTML = "<h1>There is no such page</h1>";
`;
const html = `<!doctype html><html lang="en"><title>Pumps</title><meta name="viewport" content="width=device-width"><style>button, a, input { min-height: 24px } nav { display: flex; gap: 16px }</style><nav></nav><main></main><script type="module" src="/src/app.js"></script></html>`;

/** Writes the source of the application into a folder. `isNew` is the interface after the change. */
export function writeApp(root: string, { isNew = false, lost = [] as Lost[] } = {}) {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write("package.json", JSON.stringify({ dependencies: { react: "19.2.0" } }));
  write("src/app.js", script);
  write(
    "src/look.js",
    `export const lost = ${JSON.stringify(lost)};\nexport const isNew = ${isNew};\n`,
  );
}

export interface Serving {
  url: string;
  /** What is behind the application now. */
  data: Data;
  close: () => void;
}

/** Serves it. Only who says so with each request is given the data. */
export async function serveApp(root: string): Promise<Serving> {
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const { pumps, crews, reports } = serving.data;
    const answers: Record<string, unknown> = {
      "/api/pumps": { pumps, total: pumps.length },
      "/api/crews": { data: { items: crews } },
      "/api/reports": reports,
    };
    const say = (status: number, type: string, text: string | Buffer) =>
      response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" }).end(text);
    if (path.startsWith("/api/")) {
      const isKnown = request.headers.authorization === "Bearer of-a-visitor";
      say(isKnown ? 200 : 401, "application/json", JSON.stringify(isKnown ? answers[path] : {}));
    } else if (path.startsWith("/src/"))
      say(200, "text/javascript", readFileSync(join(root, path)));
    else say(200, "text/html; charset=utf-8", html);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const serving: Serving = {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    data: first,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
  return serving;
}
