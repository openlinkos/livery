import { createHash } from "node:crypto";
import { mkdirSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join, resolve } from "node:path";
import type { ProjectFile } from "../../cli/src/project.ts";

/** What the interface has lost: the work of two buttons. `button` is a page whose button never had any. */
export type Lost = "check" | "order" | "button";

/**
 * An application with a server that keeps data, and with every way in which a page can change that data: a request,
 * a form, a message that is sent when the page is left, a worker, another window and a socket.
 */
const script = (lost: Lost[]) => `
const has = (one) => !${JSON.stringify(lost)}.includes(one);
const at = location.pathname;
const page = document.querySelector("main");
const ask = async (path, method = "GET", body) => {
  const answer = await fetch(path, { method, ...(body && { body: JSON.stringify(body) }) });
  if (!answer.ok) throw new Error("the server says " + answer.status);
  return answer.json();
};
const say = (words) => { document.querySelector("#said").textContent = words; };
/** Does it and shows what came of it, as an application does. */
const change = (path, method, body) => ask(path, method, body).then(() => say("Done"), () => say("The server cannot be reached"));
const press = (name, work) => {
  const button = document.createElement("button");
  button.textContent = name;
  button.addEventListener("click", work);
  page.append(button, " ");
};
if (at === "/") {
  // Opening the page tells the server so, and leaving it does too.
  ask("/api/seen", "POST", { page: "pumps" }).catch(() => {});
  addEventListener("pagehide", () => navigator.sendBeacon("/api/left", "pumps"));
  const draw = async () => {
    const { pumps } = await ask("/api/pumps");
    document.querySelector("#rows").innerHTML = "<table><thead><tr><th>Pump</th><th>State</th><th>Note</th><th></th></tr></thead><tbody>" +
      pumps.map((one) => \`<tr><td><a href="/pumps/\${one.id}">\${one.name}</a></td><td>\${one.state}</td><td>\${one.note}</td><td><button data-id="\${one.id}">Pause</button> <button data-id="\${one.id}">Copy</button> <button data-id="\${one.id}">Remove</button></td></tr>\`).join("") + "</tbody></table>";
  };
  page.innerHTML = '<h1>Pumps</h1><div id="rows"></div>';
  page.addEventListener("click", async ({ target }) => {
    const { id } = target.dataset;
    if (!id) return;
    const name = target.textContent;
    await change("/api/pumps/" + id + (name === "Remove" ? "" : "/" + name.toLowerCase()), name === "Remove" ? "DELETE" : "POST", {});
    await draw();
  });
  draw();
} else if (at.startsWith("/pumps/")) {
  // The server asks the pump itself who may use it, and writes that down. Nothing in the request says so.
  ask("/api/pumps/" + at.split("/")[2] + "/users").catch(() => {});
  ask("/api/pumps").then(({ pumps }) => {
    const pump = pumps.find((one) => at.endsWith("/" + one.id));
    page.innerHTML = \`<h1>\${pump.name}</h1><form><p><label>Note <input name="note" required></label></p><button>Save</button></form>\`;
    page.querySelector("form").addEventListener("submit", (event) => {
      event.preventDefault();
      change("/api/pumps/" + pump.id, "PATCH", Object.fromEntries(new FormData(event.target)));
    });
  });
} else if (at === "/import") {
  // The server looks at the file as soon as it was chosen, and once more when the button is pressed.
  page.innerHTML = '<h1>Import pumps</h1><form><p><label>File <input type="file"></label></p><p><label>Lines <textarea name="lines" required></textarea></label></p><button>Check file</button></form>';
  const check = (lines) => change("/api/import", "POST", { lines });
  page.querySelector("[type=file]").addEventListener("change", async ({ target }) => {
    const lines = await target.files[0].text();
    page.querySelector("textarea").value = lines;
    check(lines);
  });
  page.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (has("check")) check(page.querySelector("textarea").value);
  });
} else if (at === "/order") {
  page.innerHTML = '<h1>Order a pump</h1><form method="post" action="/orders"><p><label>Name <input name="name" required></label></p><button>Order</button></form>';
  if (!has("order")) page.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
} else if (at === "/fleet") {
  page.innerHTML = '<h1>Fleet</h1><p><button>Add pump</button></p><dialog aria-label="Add a pump"><h2>Add a pump</h2><form><p><label>Name <input name="name" required></label></p><p><label>Litres <input type="number" name="litres" min="0" max="20"></label></p><button>Add</button></form></dialog>';
  const dialog = page.querySelector("dialog");
  let since = 0;
  page.querySelector("button").addEventListener("click", () => { dialog.showModal(); since = performance.now(); });
  // The second half of a double click was meant for what stood here before.
  dialog.addEventListener("click", (event) => { if (event.detail > 0 && performance.now() - since < 450) event.preventDefault(); }, true);
  page.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    change("/api/pumps", "POST", Object.fromEntries(new FormData(event.target)));
  });
} else if (at === "/find") {
  // It only reads, and asks with a POST all the same.
  page.innerHTML = '<h1>Find</h1><p id="found"></p><form><h2>Days</h2><p><label>From <input type="date" name="from"></label></p><p><label>To <input type="date" name="to"></label></p><button>Show</button></form>';
  // Only what stands after the question mark is another address then.
  page.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    history.replaceState(null, "", "?" + new URLSearchParams(new FormData(event.target)));
  });
  ask("/api/find", "POST", { words: "north" }).then(({ found }) => { page.querySelector("#found").textContent = found; }, () => {});
} else if (at === "/more") {
  page.innerHTML = "<h1>More</h1>";
  press("Ring", () => say(navigator.sendBeacon("/api/ring", "now") ? "It rings" : "It does not ring"));
  press("Lamp", () => fetch("/api/lamp", { method: "PUT", body: "on", keepalive: true }).then(() => say("The lamp is on"), () => say("The lamp stays off")));
  press("Count", () => {
    const work = new Worker("/worker.js");
    work.onmessage = ({ data }) => say(data);
    work.postMessage("count");
  });
  // A worker has sockets of its own, and can be started from an address, from a text, or by another worker.
  press("Watch", () => {
    new Worker("/watch.js");
    new Worker(URL.createObjectURL(new Blob(["new WebSocket('ws://" + location.host + "/from-text')"])));
    say("It is watched");
  });
  press("Share", () => { new SharedWorker("/shared.js").port.start(); say("It is shared"); });
  press("Look outside", () => { window.open("/window"); say("A window is open"); });
  const socket = new WebSocket("ws://" + location.host + "/socket");
  press("Restart", () => { socket.send(JSON.stringify({ restart: "all" })); say("It restarts"); });
} else if (at === "/shift") {
  // It is kept as soon as somebody leaves the field, so the button has nothing left to do. It is there all the same.
  page.innerHTML = '<h1>Shift</h1><form><p><label>Who <input name="who" required></label></p><button>Save</button></form>';
  page.querySelector("input").addEventListener("change", ({ target }) => change("/api/shift", "PUT", { who: target.value }));
  page.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
} else if (at === "/window") {
  page.innerHTML = "<h1>Outside</h1>";
  ask("/api/window", "POST", {}).catch(() => {});
} else if (at === "/away") {
  page.innerHTML = "<h1>Away</h1>";
  // From here on a worker of its own sends what the page asks for.
  await navigator.serviceWorker.register("/service.js", { scope: "/away" });
  await navigator.serviceWorker.ready;
  press("Stop", () => change("/api/stop", "POST", {}));
} else if (at === "/sign-in") {
  page.innerHTML = '<h1>Sign in</h1><form><p><label>Name <input name="name"></label></p><button>Sign in</button></form>';
  page.querySelector("form").addEventListener("submit", async (event) => {
    event.preventDefault();
    await change("/api/sign-in", "POST", {});
    localStorage.setItem("signed-in", "yes");
  });
} else page.innerHTML = "<h1>There is no such page</h1>";
page.insertAdjacentHTML("beforeend", '<p id="said" role="status"></p>');
`;

const html = (lost: Lost[]) =>
  `<!doctype html><html lang="en"><title>Pumps</title><meta name="viewport" content="width=device-width"><style>button, a, input { min-height: 24px } nav { display: flex; flex-wrap: wrap; gap: 16px }</style><nav>${[
    ["/", "Pumps"],
    ["/import", "Import"],
    ["/order", "Order"],
    ["/fleet", "Fleet"],
    ["/find", "Find"],
    ["/more", "More"],
    ["/away", "Away"],
    ...(lost.includes("button") ? [["/shift", "Shift"]] : []),
  ]
    .map(([to, name]) => `<a href="${to}">${name}</a>`)
    .join(" ")}</nav><main></main><script type="module" src="/app.js"></script></html>`;

const files: Record<string, string> = {
  "/worker.js": `onmessage = () => fetch("/api/count", { method: "POST", body: "1" }).then(() => postMessage("Counted"), () => postMessage("Not counted"));`,
  "/watch.js": `new WebSocket("ws://" + location.host + "/from-address").onopen = ({ target }) => target.send("stop all");
new Worker("/inner.js");`,
  "/inner.js": `new WebSocket("ws://" + location.host + "/from-worker"); fetch("/api/inner", { method: "POST" }).catch(() => {});`,
  "/shared.js": `fetch("/api/shared", { method: "POST" }).catch(() => {}); new WebSocket("ws://" + location.host + "/from-shared");`,
  "/service.js": `new WebSocket("ws://" + location.host + "/from-service");
addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(clients.claim()));
addEventListener("fetch", (event) => event.respondWith(fetch(event.request)));`,
};

export interface Pump {
  id: string;
  name: string;
  state: string;
  note: string;
}

export interface Serving {
  url: string;
  /** What the server keeps now. */
  data: () => string;
  /** Everything that came to the server and did not only read, such as "POST /api/seen". */
  came: string[];
  lost: Lost[];
  close: () => void;
}

/** A server that does what it is told, as long as it runs. */
export async function servePumps(): Promise<Serving> {
  const pumps: Pump[] = ["North", "South", "Quay"].map((name, at) => ({
    id: `p-10${at}`,
    name: `${name} pump`,
    state: "runs",
    note: `Seen to in week ${at + 40}`,
  }));
  const log: string[] = [];
  const came: string[] = [];
  const change = (method: string, path: string, body: string) => {
    const [, , , id, what] = path.split("/");
    const pump = pumps.find((one) => one.id === id);
    if (!pump) log.push(`${method} ${path}`);
    else if (method === "DELETE") pumps.splice(pumps.indexOf(pump), 1);
    else if (method === "PATCH") Object.assign(pump, JSON.parse(body));
    else if (what === "pause") pump.state = "is paused";
    else pumps.push({ ...pump, id: `p-1${pumps.length + 10}`, name: `Copy of ${pump.name}` });
  };
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const method = request.method ?? "GET";
    let body = "";
    for await (const part of request) body += part;
    const json = (value: unknown) =>
      response
        .writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" })
        .end(JSON.stringify(value));
    if (method !== "GET") {
      came.push(`${method} ${path}`);
      if (path === "/api/find") json({ found: "North pump" });
      else {
        change(method, path, body);
        if (path === "/orders") response.writeHead(303, { Location: "/" }).end();
        else json({ done: true });
      }
      return;
    }
    if (path === "/api/pumps") {
      json({ pumps });
      return;
    }
    if (/^\/api\/pumps\/[^/]+\/users$/.test(path)) {
      came.push(`GET ${path}`);
      log.push(`asked ${path}`);
      json({ users: [] });
      return;
    }
    const file = path === "/app.js" ? script(serving.lost) : files[path];
    response
      .writeHead(200, {
        "Content-Type": file ? "text/javascript" : "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      })
      .end(file ?? html(serving.lost));
  });
  server.on("upgrade", (request, socket) => {
    came.push(`WebSocket ${request.url}`);
    const key = createHash("sha1")
      .update(`${request.headers["sec-websocket-key"]}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest("base64");
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${key}\r\n\r\n`,
    );
    socket.on("error", () => undefined);
    socket.on("data", (data: Buffer) => {
      // A frame with text. The one that closes a socket is no message.
      if (((data[0] ?? 0) & 15) === 1) came.push("a message on the socket");
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const serving: Serving = {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    data: () => JSON.stringify({ pumps, log }),
    came,
    lost: [],
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
  return serving;
}

/** What changes something on the server although it is asked for with GET. Only the project can know that. */
export const writes = ["GET /api/pumps/:one/users"];

/** A project that has this application and the style Ledger, for every command that opens its pages. */
export function writeProject(root: string, project: ProjectFile = { writes }) {
  const write = (path: string, text: string) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  write(
    "package.json",
    JSON.stringify({ dependencies: { react: "19.2.0", "react-dom": "19.2.0" } }),
  );
  write(
    "src/app.tsx",
    `import { Button } from "./ledger/components/button";\nexport const App = () => (<main><h1>Pumps</h1><nav><a href="/">Pumps</a></nav><table><tbody><tr><td>North</td></tr></tbody></table><Button>Pause</Button></main>);\n`,
  );
  write(".livery/project.json", JSON.stringify(project));
  mkdirSync(join(root, "node_modules"), { recursive: true });
  symlinkSync(resolve("node_modules/playwright"), join(root, "node_modules/playwright"));
}
