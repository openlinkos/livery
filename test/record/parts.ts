import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { build } from "vite";

/** An application of which every page is a file of its own, as a server for development sends it. */
export const parts: Record<string, string> = {
  "package.json": JSON.stringify({ dependencies: { react: "19.2.0" } }),
  "src/data/boats.js": `export const boats = ${JSON.stringify(
    ["Rope", "Buoy", "Anchor", "Chain"].map((name, at) => ({
      id: `b-10${at}`,
      name: `${name} ${"abcd"[at]}`,
      length: 7 + at * 3,
      port: ["Skerry", "Ellis"][at % 2],
      remark: `Paint side ${at + 1}`,
    })),
  )};\n`,
  "src/data/tides.js": `export const tides = ${JSON.stringify(
    [4, 11, 17].map((hour, at) => ({ id: `t-10${at}`, place: `Pier ${at + 1}`, height: hour * 9 })),
  )};\n`,
  "src/frame.js": `export function frame(words) {
  document.querySelector("nav").innerHTML = '<a href="/">Start</a> <a href="/boats">Boats</a> <a href="/tides">Tides</a> <a href="/crew">Crew</a>';
  document.querySelector("main").innerHTML = words;
}\n`,
  "src/table.js": `export function table(head, rows) {
  return "<table class='table'><thead><tr>" + head.map((one) => "<th scope='col'>" + one + "</th>").join("") + "</tr></thead><tbody>" + rows.map((row) => "<tr>" + row.map((one) => "<td>" + one + "</td>").join("") + "</tr>").join("") + "</tbody></table>";
}\n`,
  "src/pages/start.js": `export function start() { return "<h1>Harbour</h1><p>Open from six.</p>"; }\n`,
  "src/pages/boats.js": `import { boats } from "/src/data/boats.js";
import { table } from "/src/table.js";
export function list() {
  return "<h1>Boats</h1>" + table(["Name", "Length", "Port"], boats.map((one) => ["<a href='/boats/" + one.id + "'>" + one.name + "</a>", one.length + " m", one.port]));
}\n`,
  "src/pages/boat.js": `import { boats } from "/src/data/boats.js";
export function boat(id) {
  const one = boats.find((it) => it.id === id);
  return one ? "<h1>" + one.name + "</h1><dl><dt>Port</dt><dd>" + one.port + "</dd><dt>Remark</dt><dd>" + one.remark + "</dd></dl>" : "<h1>There is no such page</h1>";
}\n`,
  "src/pages/tides.js": `import { tides } from "/src/data/tides.js";
import { table } from "/src/table.js";
export function water() {
  return "<h1>Tides</h1>" + table(["Place", "Height"], tides.map((one) => [one.place, one.height + " cm"]));
}\n`,
  "src/pages/crew.js": `export function crew() {
  return "<h1>Crew</h1><form><label>Name <input name='name' required></label><button>Sign on</button></form>";
}
export function sign(form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    await fetch("/api/crew", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(form))) }).catch(() => {});
    document.querySelector("main").insertAdjacentHTML("beforeend", "<p>Welcome aboard</p>");
  });
}\n`,
  "src/app.js": `import { frame } from "/src/frame.js";
import { boat } from "/src/pages/boat.js";
import { list } from "/src/pages/boats.js";
import { crew, sign } from "/src/pages/crew.js";
import { start } from "/src/pages/start.js";
import { water } from "/src/pages/tides.js";
function app() {
  const at = location.pathname;
  if (at === "/") return frame(start());
  if (at === "/boats") return frame(list());
  if (at === "/tides") return frame(water());
  if (at === "/crew") {
    frame(crew());
    return sign(document.querySelector("form"));
  }
  return frame(boat(at.split("/")[2]));
}
app();\n`,
};

export function writeParts(root: string, changes: Record<string, string> = {}) {
  for (const [path, text] of Object.entries({ ...parts, ...changes })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}

/** Puts the application together into one script with its source map, and gives back its text. */
export async function buildParts(root: string, name = "app.js", minify = false): Promise<string> {
  await build({
    root,
    configFile: false,
    logLevel: "silent",
    resolve: { alias: { "/src": join(root, "src") } },
    build: {
      sourcemap: true,
      minify,
      emptyOutDir: false,
      rollupOptions: { input: join(root, "src/app.js"), output: { entryFileNames: name } },
    },
  });
  return readFileSync(join(root, "dist", name), "utf8");
}
