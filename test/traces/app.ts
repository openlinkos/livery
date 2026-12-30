import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join } from "node:path";

/** What the interface has lost on the page of visits: a column, a filter, a link. */
export type Lost = "reason" | "filter" | "file";

export interface Data {
  crates: { id: string; name: string; litres: number }[];
  /** The newest first. Nothing in a visit is a name of it. */
  visits: { at: string; person: string; address: string; reason?: string }[];
  /** The newest first. Whoever signs in ends the session that they had. */
  sessions: { id: string; person: string; device: string; note?: string }[];
}

const crates = (names: [string, string][]) =>
  names.map(([id, name], at) => ({ id, name, litres: 40 + at * 15 }));
/** What was there before anybody opened the application with a browser of the command. */
export const seeded = (): Data => ({
  crates: crates([
    ["c-101", "North crate"],
    ["c-102", "South crate"],
    ["c-103", "Quay crate"],
    ["c-104", "Mole crate"],
  ]),
  visits: ["Late delivery", "Stock count", "Handover"].map((reason, at) => ({
    at: `2026-11-0${3 - at}T09:00:00.000Z`,
    person: "Olaf",
    address: "/",
    reason,
  })),
  sessions: ["Left at noon", "Lost the phone", "Shift was over"].map((note, at) => ({
    id: `s-${3 - at}`,
    person: "Olaf",
    device: `Tablet ${3 - at}`,
    note,
  })),
});
export const otherCrates = crates([
  ["c-301", "Harbour crate"],
  ["c-302", "Lock crate"],
]);

/** As many as a list shows. A real one stops too, so what is new pushes out what is old. */
export const most = { visits: 400, sessions: 12 };

const script = `
import { lost, isNew } from "/src/look.js";
const has = (one) => !lost.includes(one);
const at = location.pathname;
const page = document.querySelector("main");
const ask = async (path) => (await fetch(path)).json();
const send = (path, body) => fetch(path, { method: "POST", body: JSON.stringify(body) });
const listen = (work) => page.querySelector("form").addEventListener("submit", (event) => {
  event.preventDefault();
  work(Object.fromEntries(new FormData(event.target)));
});
const table = (heads, rows) => "<table><thead><tr>" + heads.map((one) => \`<th>\${one}</th>\`).join("") + "</tr></thead><tbody>" + rows.map((row) => "<tr>" + row.map((one) => \`<td>\${one ?? ""}</td>\`).join("") + "</tr>").join("") + "</tbody></table>";
if (at !== "/sign-in") document.querySelector("nav").innerHTML = '<a href="/">Crates</a> <a href="/visits">Visits</a> <a href="/sessions">Sessions</a>';
if (at === "/sign-in") {
  page.innerHTML = '<h1>Sign in</h1><form><p><label>Name <input name="name" required></label></p><button>Sign in</button></form>';
  listen(async (body) => { await send("/api/sign-in", body); location.href = "/"; });
} else if (at === "/") {
  const { crates } = await ask("/api/crates");
  page.innerHTML = "<h1>Crates</h1>" + table(["Crate", "Litres"], crates.map((one) => [one.name, one.litres + " l"]));
} else if (at === "/visits") {
  // What is newest comes with the clock, as in an application that shows the last seven days.
  const { visits, total } = await ask("/api/visits?limit=${most.visits}&from=" + new Date(Date.now() - 7e9).toISOString());
  page.innerHTML = "<h1>Visits</h1><p>All visits " + total + "</p>" + (has("file") ? '<p><a download href="/files/visits">Download</a></p>' : "")
    + "<form><h2>Leave a remark</h2>" + (has("filter") ? '<p><label>Person <input name="person" required></label></p>' : "") + '<p><label>Remark <input name="remark" required></label></p><button>Save remark</button></form>'
    + table(["Person", "Page", ...(has("reason") ? ["Reason"] : [])], visits.map((one) => [one.person, one.address, ...(has("reason") ? [one.reason] : [])]));
  listen((body) => send("/api/remarks", body).catch(() => {}));
} else if (at === "/sessions") {
  const { sessions } = await ask("/api/sessions");
  page.innerHTML = "<h1>Sessions</h1><ul>" + sessions.map((one) => \`<li>\${one.device}, \${one.person} \${one.note ? \`<a href="/notes/\${one.id}">Note: \${one.note}</a>\` : ""}</li>\`).join("") + "</ul>";
} else if (at.startsWith("/notes/")) {
  const { note } = await ask("/api" + at);
  page.innerHTML = note ? \`<h1>Note</h1><p>\${note}</p>\` : "<h1>There is no such page</h1>";
} else page.innerHTML = "<h1>There is no such page</h1>";
if (isNew) document.body.className = "new";
`;
const html = `<!doctype html><html lang="en"><title>Depot</title><meta name="viewport" content="width=device-width"><style>button, a, input { min-height: 24px } nav { display: flex; gap: 16px } .new { font-family: sans-serif }</style><nav></nav><main></main><script type="module" src="/src/app.js"></script></html>`;

/** Writes the source of the application into a folder. `isNew` is the interface after the change. */
export function writeApp(root: string, { isNew = false, lost = [] as Lost[] } = {}) {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write("package.json", JSON.stringify({ dependencies: { react: "19.2.0" } }));
  write(
    ".livery/project.json",
    JSON.stringify({
      signIn: { at: "/sign-in", steps: [{ fill: "Name", with: "Mara" }, "Sign in"] },
    }),
  );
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
  /** Does what a browser does that signs in and opens as many pages, as every run of a command does. */
  visit: (pages: number) => void;
  close: () => void;
}

/** Serves it. Whoever signs in is written down, and so is every page that somebody opens who has signed in. */
export async function serveApp(root: string): Promise<Serving> {
  let signIns = 3;
  const signIn = (person: string) => {
    const id = `s-${++signIns}`;
    serving.data.sessions.unshift({ id, person, device: `Browser ${signIns}` });
    return id;
  };
  const open = (person: string, address: string) =>
    serving.data.visits.unshift({ at: new Date().toISOString(), person, address });
  const server = createServer((request, response) => {
    const { pathname, searchParams } = new URL(request.url ?? "/", "http://localhost");
    const own = /session=([\w-]+)/.exec(request.headers.cookie ?? "")?.[1];
    const { crates, visits, sessions } = serving.data;
    const say = (status: number, type: string, text: string | Buffer, more = {}) =>
      response
        .writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", ...more })
        .end(text);
    const give = (value: unknown, more = {}) =>
      say(200, "application/json", JSON.stringify(value), more);
    if (pathname === "/api/sign-in") {
      give({}, { "Set-Cookie": `session=${signIn("Mara")}; Path=/` });
    } else if (pathname.startsWith("/src/"))
      say(200, "text/javascript", readFileSync(join(root, pathname)));
    else if (!pathname.startsWith("/api/")) {
      if (own && pathname !== "/sign-in") open("Mara", pathname);
      say(200, "text/html; charset=utf-8", html);
    } else if (!own) say(401, "application/json", "{}");
    else if (pathname === "/api/crates") give({ crates });
    else if (pathname === "/api/visits") {
      const from = searchParams.get("from") ?? "";
      const all = visits.filter((one) => one.at > from || one.reason);
      give({ visits: all.slice(0, most.visits), total: all.length });
    } else if (pathname === "/api/sessions") give({ sessions: sessions.slice(0, most.sessions) });
    else if (pathname.startsWith("/api/notes/"))
      give({ note: sessions.find((one) => pathname.endsWith(`/${one.id}`))?.note });
    else say(404, "application/json", "{}");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const serving: Serving = {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    data: seeded(),
    visit: (pages) => {
      signIn("Mara");
      for (let at = 0; at < pages; at++) open("Mara", "/");
    },
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
  return serving;
}
