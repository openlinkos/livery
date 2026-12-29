import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join, resolve } from "node:path";

/** What the interface of the test application has lost. Everything else is drawn in another way, and is there. */
export type Lost =
  "link" | "field" | "mark" | "submit" | "fact" | "nought" | "order" | "flow" | "moved" | "test";

const orders = Array.from({ length: 6 }, (_, at) => ({
  id: `A-10${at}`,
  customer: ["Dun Harbour", "Port Ellis", "Skerry Light"][at % 3],
  weight: 120 + at * 35,
  state: at < 2 ? "open" : at < 5 ? "sent" : "late",
  due: `2026-11-${10 + at}`,
  remark: `Keep upright, crate ${at + 1}`,
}));

/** The application without a framework: a module with data, and one that draws the pages from it. */
const script = `
import { orders } from "/src/data/orders.js";
import { lost, isNew } from "/src/look.js";
const has = (one) => !lost.includes(one);
const at = location.pathname;
const all = [...orders, ...JSON.parse(sessionStorage.getItem("added") ?? "[]")];
const query = new URLSearchParams(location.search);
const draw = () => {
  const words = document.querySelector("#search")?.value.toLowerCase() ?? "";
  const state = query.get("state");
  const found = all.filter((one) => one.customer.toLowerCase().includes(words));
  const shown = found.filter((one) => !state || one.state === state);
  const by = query.get("by");
  if (by) shown.sort((one, other) => (one[by] > other[by] ? 1 : one[by] < other[by] ? -1 : 0));
  const states = ["open", "sent", "late"];
  document.querySelector("#counts").innerHTML = states
    .map((one) => [one, found.filter((it) => it.state === one).length])
    .filter(([, many]) => many > 0 || has("nought"))
    .map(([one, many]) => \`<button data-state="\${one}">\${one[0].toUpperCase() + one.slice(1)} \${many}</button>\`)
    .join(" ");
  const row = (one) => \`<tr><td><a href="/orders/\${one.id}">\${one.id}</a></td><td>\${one.customer}</td><td>\${has("fact") ? one.weight + " kg" : ""}</td><td>\${one.due}</td></tr>\`;
  const bodies = has("order") ? [shown] : states.map((one) => shown.filter((it) => it.state === one)).filter((it) => it.length);
  document.querySelector("#rows").innerHTML = \`<table><thead><tr>\${[["id", "Order"], ["customer", "Customer"], ["weight", "Weight"], ["due", "Due"]]
    .map(([key, label]) => \`<th scope="col"><button data-by="\${key}">\${label}</button></th>\`)
    .join("")}</tr></thead>\${bodies.map((it) => \`<tbody>\${it.map(row).join("")}</tbody>\`).join("")}</table>\`;
};
const go = (more) => {
  for (const [name, value] of Object.entries(more)) query.set(name, value);
  history.replaceState(null, "", "?" + query);
  draw();
};
const page = document.querySelector("main");
const order = all.find((one) => at === "/orders/" + one.id);
document.querySelector("nav").innerHTML = \`<a href="/">Start</a> <a href="/orders">Orders</a>\${has("link") ? ' <a href="/help">Help</a>' : ""}\`;
if (at === "/") page.innerHTML = \`<h1>Station</h1><p>\${all.length} orders</p>\${has("moved") ? "" : "<p>" + orders.map((one) => one.remark).join(", ") + "</p>"}\`;
else if (at === "/help") page.innerHTML = "<h1>Help</h1><p>Call the station.</p>";
else if (at === "/orders") {
  page.innerHTML = \`<h1>Orders</h1><a href="/orders/new">Add order</a><label>Search <input id="search" type="search"></label><div id="counts"></div><div id="rows"></div>\`;
  page.addEventListener("input", draw);
  page.addEventListener("click", ({ target }) => {
    if (target.dataset.state) go({ state: target.dataset.state });
    if (target.dataset.by) go({ by: target.dataset.by });
  });
  draw();
} else if (at === "/orders/new") {
  const field = (label, name, type) => \`<p><label>\${label} <input name="\${name}" type="\${type}"\${has("mark") ? " required" : ""}></label></p>\`;
  page.innerHTML = \`<h1>Add order</h1><form>\${field("Customer", "customer", "text")}\${field("Weight", "weight", "number")}\${has("field") ? field("Contact", "contact", "email") : ""}<button>\${isNew ? "Enter order" : "Add order"}</button></form>\`;
  page.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const { customer, weight, ...more } = Object.fromEntries(new FormData(event.target));
    if (has("submit")) await fetch("/api/orders", { method: "POST", body: JSON.stringify({ customer, weight, ...more }) }).catch(() => {});
    sessionStorage.setItem("added", JSON.stringify([{ id: "A-200", customer, weight: Number(weight), state: "open", due: "2026-12-01", remark: "New" }]));
    location.href = "/orders";
  });
} else if (order) {
  page.innerHTML = \`<h1>\${order.id}</h1><dl><dt>Customer</dt><dd>\${order.customer}</dd><dt>Weight</dt><dd>\${order.weight} kg</dd>\${has("moved") ? "<dt>Remark</dt><dd>" + order.remark + "</dd>" : ""}</dl><p id="state">\${order.state}</p>\${has("flow") ? '<button id="send">Mark as sent</button>' : ""}\`;
  page.querySelector("#send")?.addEventListener("click", () => {
    page.querySelector("#state").textContent = "It left the station today";
  });
} else page.innerHTML = "<h1>There is no such page</h1>";
`;

const html = `<!doctype html><html lang="en"><title>Station</title><meta name="viewport" content="width=device-width"><style>button, a, input { min-height: 24px } nav { display: flex; gap: 16px }</style><nav></nav><aside><h2>Station east</h2></aside><main></main><script type="module" src="/src/app.js"></script></html>`;

/** Writes the application into a folder. \`isNew\` is the interface after the change. */
export function writeApp(root: string, { isNew = false, lost = [] as Lost[] } = {}) {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write("package.json", JSON.stringify({ dependencies: { react: "19.2.0" } }));
  write("src/data/orders.js", `export const orders = ${JSON.stringify(orders)};\n`);
  write(
    "src/look.js",
    `export const lost = ${JSON.stringify(lost)};\nexport const isNew = ${isNew};\n`,
  );
  write("src/app.js", script);
  // Nobody runs this test. The command reads what it expects.
  write(
    "tests/orders.spec.ts",
    `await expect(page.getByText("A-100")).${lost.includes("test") ? "toBeAttached" : "toBeVisible"}();\n`,
  );
}

/** The command takes the Playwright of the project, which is the one of this repository here. */
export function lendPlaywright(root: string) {
  mkdirSync(join(root, "node_modules"), { recursive: true });
  symlinkSync(resolve("node_modules/playwright"), join(root, "node_modules/playwright"));
}

/** `asked` holds the address of every page that was loaded. The script can be one that was built. */
export async function serveApp(
  root: string,
  script = "/src/app.js",
): Promise<{ url: string; asked: string[]; close: () => void }> {
  const asked: string[] = [];
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    if (/^\/(src|dist)\//.test(path))
      response
        .writeHead(200, { "Content-Type": "text/javascript", "Cache-Control": "no-store" })
        .end(readFileSync(join(root, path)));
    else {
      asked.push(path);
      response
        .writeHead(200, { "Content-Type": "text/html; charset=utf-8" })
        .end(html.replace("/src/app.js", script));
    }
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    asked,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}
