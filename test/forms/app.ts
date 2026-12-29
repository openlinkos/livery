import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

/** Forms whose button stays switched off until they have what they need, and that do not say what it is. */
const forms: Record<string, { html: string; isReady: string; beside?: string }> = {
  // One of the boxes, whichever.
  "/plan": {
    html: `<label>Name <input name="name"></label>${["North", "South", "Quay"]
      .map((one) => `<label><input type="checkbox" name="pump" value="${one}"> ${one}</label>`)
      .join("")}`,
    isReady: "data.name && data.pump",
  },
  // The boxes stand beside the form and not in it.
  "/order": {
    beside: `<aside><label><input type="checkbox" form="form" name="pump" value="North"> North pump</label></aside>`,
    html: `<label>Words <input name="words"></label>`,
    isReady: "data.words && data.pump",
  },
  // It is full already, and there is nothing to save until something is another one.
  "/role": {
    html: `<fieldset><legend>Role</legend><label><input type="radio" name="role" value="reader" checked> Reader</label><label><input type="radio" name="role" value="keeper"> Keeper</label></fieldset>`,
    isReady: 'data.role !== "reader"',
  },
  // Several fields have the same name, as each part has one for whom it is about.
  "/rule": {
    html: `<label>Name <input name="name"></label><fieldset><legend>For</legend><select name="who" aria-label="Name"><option value="">Choose</option><option>Anna</option></select></fieldset><fieldset><legend>Of</legend><select name="pump" aria-label="Name"><option value="">Choose</option><option>North</option></select></fieldset>`,
    isReady: "data.name && data.who && data.pump",
  },
  // A name of small letters only, and the form says so without a sign at the field.
  "/agent": {
    html: `<label>Short name <input name="name" oninput="this.value = this.value.toLowerCase()"></label>`,
    isReady: "/^[a-z0-9-]{2,20}$/.test(data.name)",
  },
  // What stood in it had the form that is needed.
  "/copy": {
    html: `<label>Folder <input name="folder" value="/tmp/"></label><label>Words <input name="words"></label>`,
    isReady: 'data.words && data.folder.startsWith("/")',
  },
  // It closes, and what was chosen stands on the page. Nothing is sent.
  "/draft": {
    html: `<label><input type="checkbox" name="pump" value="North"> <span>North pump</span></label>`,
    isReady: "data.pump",
  },
  // Only what it proposes is known.
  "/team": {
    html: `<label>Person <input name="person" list="people"></label><datalist id="people"><option value="anna">Anna Berg</option></datalist>`,
    isReady: 'data.person === "anna"',
  },
  // The project keeps from the server what this form would show, so there is nothing to choose.
  "/found": { html: `<p id="users">Nobody was found</p>`, isReady: "data.user" },
};

const page = (at: string) => {
  const form = forms[at];
  const title = `Form ${at.slice(1)}`;
  const links = Object.keys(forms).map((one) => `<a href="${one}">${one.slice(1)}</a>`);
  if (!form)
    return `<!doctype html><html lang="en"><title>Forms</title><main><h1>Forms</h1><nav>${links.join(" ")}</nav></main></html>`;
  return `<!doctype html><html lang="en"><title>${title}</title><main><h1>${title}</h1>${form.beside ?? ""}<form id="form" aria-label="${title}">${form.html}<button disabled>Send</button></form><p role="status"></p></main><script>
const form = document.querySelector("form");
const button = document.querySelector("button");
const read = () => Object.fromEntries(new FormData(form));
const look = () => { const data = read(); button.disabled = !(${form.isReady}); };
document.addEventListener("input", look);
document.addEventListener("change", look);
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if ("${at}" === "/draft") {
    form.outerHTML = "<ul><li>North pump</li></ul>";
    return;
  }
  await fetch("/api${at}", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(read()) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was sent";
});
if ("${at}" === "/found") fetch("/api/found/users").then((one) => one.json()).then((all) => {
  document.querySelector("#users").innerHTML = all.map((one) => '<label><input type="checkbox" name="user" value="' + one + '"> ' + one + "</label>").join("");
}).catch(() => undefined);
</script></html>`;
};

/** A server with these forms, as long as the work goes on. */
export async function formsServed<Result>(root: string, work: (url: string) => Promise<Result>) {
  mkdirSync(join(root, ".livery"), { recursive: true });
  writeFileSync(
    join(root, ".livery/project.json"),
    JSON.stringify({ writes: ["GET /api/found/users"] }),
  );
  const server = createServer((request, response) => {
    const at = new URL(request.url ?? "/", "http://forms").pathname;
    if (at.startsWith("/api/")) {
      response.end(at === "/api/found/users" ? '["anna"]' : "{}");
      return;
    }
    response.writeHead(at === "/" || at in forms ? 200 : 404, { "content-type": "text/html" });
    response.end(page(at));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
