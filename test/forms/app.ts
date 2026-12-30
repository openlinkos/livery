import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { rounds } from "./rounds.ts";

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
  // Its button is not there before somebody has changed something.
  "/late": {
    html: `<label>Name <input name="name" value="Quay"></label><style>button:disabled { display: none; }</style>`,
    isReady: 'data.name !== "Quay"',
  },
  // Nothing is chosen at first, and what one takes does not matter to the form.
  "/colour": {
    html: `<label>Colour <select name="colour"><option value="">Choose</option><option>Red</option><option>Green</option></select></label><label>Size <select name="size"><option>Small</option><option>Large</option></select></label>`,
    isReady: "data.colour",
  },
  // Each box is a field here. In another interface they are one field with several boxes.
  "/places": {
    html: `<label>Name <input name="name"></label><label>Note <input name="note"></label><label><input type="checkbox" name="north" value="yes"> North</label><label><input type="checkbox" name="south" value="yes"> South</label>`,
    isReady: "data.name",
  },
  // The project keeps from the server what this form would show, so there is nothing to choose.
  "/found": { html: `<p id="users">Nobody was found</p>`, isReady: "data.user" },
};

/** Some of the fields come only with the last ones. */
const kinds = [
  "Password",
  ...Array.from({ length: 23 }, (_, at) => `Key ${at + 1}`),
  "Card",
  "Note",
];

/**
 * What a sensor looks at decides which other choices its form has, and two of these bring fields of their own. The last
 * kind has neither of the two. The old interface has the choices of the browser. The new ones have buttons with a list,
 * and a sign stands in each button beside what is chosen. While a list is open, the form stays within reach or not. A
 * list that is explained says more of an option than the button does, and marks the one that is chosen.
 */
const sensor = (
  look: "old" | "open" | "covered" | "explained",
) => `<form aria-label="New sensor"></form><script>
const isOld = ${look === "old"};
const isCovered = ${look === "covered" || look === "explained"};
const isExplained = ${look === "explained"};
const form = document.querySelector("form");
const kinds = ["Web page", ...Array.from({ length: 26 }, (_, at) => "Probe " + (at + 1)), "Group"];
const chosen = { Kind: "Web page", Method: "Get", Answer: "Be there" };
const options = { Kind: kinds, Method: ["Get", "Post"], Answer: ["Be there", "Have a word in it"] };
const choice = (name) => isOld
  ? '<p><label>' + name + ' <select name="' + name + '">' + options[name].map((one) => '<option' + (one === chosen[name] ? " selected" : "") + '>' + one + "</option>").join("") + "</select></label></p>"
  : '<p><span id="' + name + '">' + name + '</span> <button type="button" role="combobox" aria-expanded="false" aria-controls="list" aria-labelledby="' + name + '" data-of="' + name + '">' + chosen[name] + '<svg aria-hidden="true" width="9" height="9"><text>▼</text></svg></button></p>';
const field = (name) => '<p><label>' + name + ' <input name="' + name + '"></label></p>';
const draw = () => {
  const own = chosen.Kind === "Web page"
    ? [choice("Method"), chosen.Method === "Post" ? field("Words to send") : "", choice("Answer"), chosen.Answer === "Be there" ? "" : field("Word to find")]
    : chosen.Kind === "Group" ? [] : [field("Port")];
  form.innerHTML = [field("Name"), choice("Kind"), ...own, "<button>Add</button>"].join("");
};
const take = (name, value) => { chosen[name] = value; draw(); };
form.addEventListener("change", (event) => { if (event.target.matches("select")) take(event.target.name, event.target.value); });
const close = () => {
  document.querySelector("#list")?.remove();
  document.querySelector("[aria-expanded=true]")?.setAttribute("aria-expanded", "false");
  form.removeAttribute("aria-hidden");
};
document.addEventListener("keydown", (event) => { if (event.key === "Escape") close(); });
form.addEventListener("click", (event) => {
  const button = event.target.closest("[role=combobox]");
  close();
  if (!button) return;
  button.setAttribute("aria-expanded", "true");
  const name = button.dataset.of;
  const list = Object.assign(document.createElement("div"), { id: "list" });
  list.setAttribute("role", "listbox");
  list.innerHTML = options[name].map((one) => '<div role="option"' + (isExplained ? ' aria-selected="' + (one === chosen[name]) + '"' : "") + '><b>' + one + "</b>" + (isExplained ? " <small>One of them</small>" : "") + "</div>").join("");
  list.addEventListener("click", ({ target }) => { close(); take(name, target.closest("[role=option]").querySelector("b").textContent); });
  document.querySelector("main").append(list);
  if (isCovered) form.setAttribute("aria-hidden", "true");
});
form.addEventListener("submit", (event) => event.preventDefault());
draw();
</script>`;

/**
 * What an item is decides which fields its form has. Each of these interfaces has the same kinds with the same fields,
 * and lets one of them be chosen in another way: in a list, or with all kinds beside each other. Those are boxes of the
 * browser, boxes that a style draws, buttons that say which one is chosen, or buttons that are pressed. More of them
 * look alike than are pressed as buttons. One kind brings another choice, and one a button, and both bring a field more.
 */
const card = (look: "list" | "boxes" | "drawn" | "chosen" | "pressed" | "covered" | "unnamed") => `
<style>[role=radio] { cursor: pointer } .drawn { display: inline-block; width: 16px; height: 16px; border: 1px solid } .hidden { position: absolute; width: 1px; height: 1px; opacity: 0 }</style>
<form aria-label="New card"></form><script>
const look = "${look}";
const form = document.querySelector("form");
const options = { Kind: ["Door", "Gate", "Boat", "Crane", "Lamp", "Rope", "Shed"], Lock: ["Key", "Code"] };
const chosen = { Kind: "Door", Lock: "Key" };
let isMore = false;
const field = (name) => "<p><label>" + name + ' <input name="' + name + '"></label></p>';
const own = {
  Door: ["Width"], Gate: ["Height"], Boat: ["Harbour"], Crane: ["Load"], Lamp: [], Rope: ["Length"], Shed: ["Roof"],
};
const one = (name, value) => {
  const is = chosen[name] === value;
  const data = ' data-name="' + name + '" data-value="' + value + '"';
  if (look === "chosen") return '<button type="button" role="radio" aria-checked="' + is + '"' + data + ">" + value + "</button>";
  if (look === "pressed") return '<button type="button" aria-pressed="' + is + '"' + data + ">" + value + "</button>";
  // As a library draws it: what is seen is no button, and the box of the browser is beside it for the form alone.
  if (look === "drawn") return '<label><span role="radio" class="drawn" tabindex="0" aria-checked="' + is + '" aria-labelledby="' + value + '"' + data + '></span><input type="radio" class="hidden" aria-hidden="true" tabindex="-1"><span id="' + value + '">' + value + "</span><small>One of them</small></label>";
  return '<label><input type="radio" class="hidden" name="' + name + '"' + (is ? " checked" : "") + data + "> " + value + "</label>";
};
const choice = (name) => {
  if (look === "list") return "<p><label>" + name + ' <select data-name="' + name + '">' + options[name].map((it) => "<option" + (it === chosen[name] ? " selected" : "") + ">" + it + "</option>").join("") + "</select></label></p>";
  const all = options[name].map((it) => one(name, it)).join(" ");
  if (look === "unnamed") return "<div>" + all + "</div>";
  if (look === "pressed") return '<div role="group" aria-label="' + name + '">' + all + "</div>";
  if (look === "boxes") return "<fieldset><legend>" + name + "</legend>" + all + "</fieldset>";
  return '<div role="radiogroup" aria-label="' + name + '">' + all + "</div>";
};
const draw = () => {
  const more = chosen.Kind === "Gate" ? [choice("Lock"), chosen.Lock === "Code" ? field("Digits") : ""]
    : chosen.Kind === "Boat" ? ['<button type="button" id="more">Add a guest</button>', isMore ? field("Guest") : ""] : [];
  form.innerHTML = [field("Name"), choice("Kind"), ...own[chosen.Kind].map(field), ...more, "<button>Add</button>"].join("");
};
const take = ({ name, value }) => { chosen[name] = value; isMore = false; draw(); };
form.addEventListener("change", ({ target }) => { if (target.dataset.name) take({ name: target.dataset.name, value: target.dataset.value ?? target.value }); });
form.addEventListener("click", ({ target }) => {
  if (target.id === "more") { isMore = true; draw(); }
  if (target.matches("[role=radio], [aria-pressed]")) take(target.dataset);
});
form.addEventListener("submit", (event) => event.preventDefault());
draw();
if (look === "covered") document.body.append(Object.assign(document.createElement("div"), { style: "position: fixed; inset: 0" }));
</script>`;

/**
 * Two amounts, each with its unit. In the old interface a label names the amount, and the unit has a name of its own.
 * In the new one both have the name of the amount, and the unit stands first. Another one has a third amount, with the
 * name of the first.
 */
const pace = (look: "old" | "new" | "more") => {
  const units = ["Hours", "Days"];
  const row = (id: string, name: string, value: number) =>
    look === "old"
      ? `<p><label>${name} <input type="number" name="${id}" value="${value}"></label> <select name="${id}-unit" aria-label="Unit">${units.map((one) => `<option>${one}</option>`).join("")}</select></p>`
      : `<p><span id="${id}">${name}</span> <button type="button" role="combobox" aria-expanded="false" aria-label="Unit" aria-labelledby="${id}">Hours</button> <input type="number" name="${id}" value="${value}" aria-labelledby="${id}"></p>`;
  const rows = [row("valid", "Valid for", 4), row("remind", "Remind after", 2)];
  if (look === "more") rows.unshift(row("before", "Valid for", 1));
  return `<form aria-label="Pace">${rows.join("")}<button>Save</button></form><p role="status"></p><script>
const form = document.querySelector("form");
form.addEventListener("click", ({ target }) => {
  if (!target.matches("[role=combobox]")) return;
  const list = document.createElement("div");
  list.setAttribute("role", "listbox");
  list.innerHTML = ${JSON.stringify(units.map((one) => `<div role="option">${one}</div>`).join(""))};
  list.addEventListener("click", (event) => { target.textContent = event.target.textContent; list.remove(); });
  document.querySelector("main").append(list);
});
document.addEventListener("keydown", ({ key }) => { if (key === "Escape") document.querySelector("[role=listbox]")?.remove(); });
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const said = ["valid", "remind"].map((id) => {
    const amount = form.elements[id];
    const unit = form.elements[id + "-unit"]?.value ?? amount.parentElement.querySelector("button").textContent;
    return id + " " + amount.value + " " + unit;
  });
  await fetch("/api/pace", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ said }) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = said.join(", ");
});
</script>`;
};

/** A form with two fields that nothing marks as required. It goes out when `isReady` is true. */
const sending = (title: string, isReady: string) =>
  `<form aria-label="${title}" novalidate><label>Name <input name="name"></label><label>Place <input name="place"></label><button>Save</button></form><p role="status"></p><script>
const form = document.querySelector("form");
const mark = (isWrong) => { form.elements.name.setAttribute("aria-invalid", String(isWrong)); return true; };
const say = (words) => { document.querySelector("[role=status]").textContent = words; return !words; };
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!(${isReady})) return;
  await fetch("/api/things", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was sent";
});
</script>`;

/** Pages that nothing leads to. A test names them. */
const others: Record<string, string> = {
  ...rounds,
  // What is asked for depends on the kind, and the kinds stand in a list that opens. It takes a moment to go away.
  "/item": `<form aria-label="New item"><label>Name <input name="name"></label>
<span id="kind">Kind</span> <button type="button" role="combobox" aria-labelledby="kind" aria-expanded="false" aria-controls="kinds">Password</button>
<div role="listbox" id="kinds" hidden>${kinds.map((one) => `<div role="option">${one}</div>`).join("")}</div>
<div id="more"><label>Word <input name="word"></label></div>
<label>Folder <select name="folder"><option>Home</option><option>Work</option></select></label>
<span id="kept">Kept for</span> <input type="number" name="kept" aria-labelledby="kept"> <select name="unit" aria-label="Unit" aria-labelledby="kept"><option>Days</option><option>Years</option></select><button>Add</button></form><script>
const [kind, list, more] = ["[role=combobox]", "#kinds", "#more"].map((one) => document.querySelector(one));
const open = (is) => {
  if (is) list.hidden = false;
  else setTimeout(() => { list.hidden = true; }, 200);
  list.style.pointerEvents = is ? "" : "none";
  kind.setAttribute("aria-expanded", is);
};
kind.addEventListener("click", () => open(kind.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", (event) => { if (event.key === "Escape") open(false); });
list.addEventListener("click", (event) => {
  kind.textContent = event.target.textContent;
  open(false);
  more.innerHTML = { Password: '<label>Word <input name="word"></label>', Card: '<label>Number <input name="number"></label><label>Month <input name="month"></label>', Note: "" }[kind.textContent] ?? '<label>Word <input name="word"></label>';
});
document.querySelector("form").addEventListener("submit", (event) => event.preventDefault());
</script>`,
  "/pace": pace("old"),
  "/pace-new": pace("new"),
  "/pace-more": pace("more"),
  "/sensor": sensor("old"),
  "/sensor-open": sensor("open"),
  "/sensor-covered": sensor("covered"),
  "/sensor-explained": sensor("explained"),
  "/card": card("list"),
  "/card-boxes": card("boxes"),
  "/card-drawn": card("drawn"),
  "/card-chosen": card("chosen"),
  "/card-pressed": card("pressed"),
  "/card-covered": card("covered"),
  "/card-unnamed": card("unnamed"),
  // One choice changes the language and is kept at once. After it comes another one that brings a field.
  "/voice": `<form aria-label="Voice"></form><script>
const form = document.querySelector("form");
const words = { en: ["Language", "Notices", "None", "By mail", "Address"], de: ["Sprache", "Hinweise", "Keine", "Per Post", "Adresse"] };
const chosen = { language: "en", notices: "none" };
const one = (name, value, label) => '<label><input type="radio" name="' + name + '" value="' + value + '"' + (chosen[name] === value ? " checked" : "") + "> " + label + "</label>";
const draw = () => {
  document.documentElement.lang = chosen.language;
  const [language, notices, none, mail, address] = words[chosen.language];
  form.innerHTML = "<fieldset><legend>" + language + "</legend>" + one("language", "en", "English") + one("language", "de", "Deutsch") + "</fieldset><fieldset><legend>" + notices + "</legend>" + one("notices", "none", none) + one("notices", "mail", mail) + "</fieldset>" + (chosen.notices === "mail" ? "<label>" + address + ' <input name="address"></label>' : "") + "<button>Save</button>";
};
form.addEventListener("change", ({ target }) => {
  if (!(target.name in chosen)) return;
  chosen[target.name] = target.value;
  if (target.name === "language") fetch("/api/voice", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ language: target.value }) }).catch(() => undefined);
  draw();
});
form.addEventListener("submit", (event) => event.preventDefault());
draw();
</script>`,
  // The filter of a list is a choice, and the address says what is chosen. One of its options opens a form, and
  // another one shows two days that work at once. Without anything chosen the page takes longest.
  "/log": `<div id="filters"></div><div id="own"></div>
<table><tr><td>Anna went in</td></tr></table><script>
const set = (name, value) => { const to = new URL(location); to.searchParams.set(name, value); if (/since|until/.test(name)) to.searchParams.delete("range"); history.replaceState(null, "", to); };
const own = {
  own: '<form aria-label="Own time"><label>From <input name="from"></label><button>Take</button></form>',
  days: '<label>First day <input type="date" name="since"></label><label>Last day <input type="date" name="until"></label>',
};
const draw = () => {
  document.querySelector("#filters").innerHTML = '<label>Person <select id="person"><option value="">Everybody</option><option value="anna">Anna</option></select></label><label>Time <select id="time"><option value="">Always</option><option value="day">Today</option><option value="own">Own time</option><option value="days">Between two days</option></select></label>';
  document.querySelector("#person").addEventListener("change", (event) => set("person", event.target.value));
  document.querySelector("#time").addEventListener("change", (event) => {
    document.querySelector("#own").innerHTML = own[event.target.value] ?? "";
    for (const one of document.querySelectorAll("[type=date]")) one.addEventListener("change", () => set(one.name, one.value));
    if (event.target.value === "day") set("range", "day");
  });
};
if (location.search) draw();
else fetch("/api/log").then(draw);
</script>`,
  // Its button is never off, and says nothing when there is no box ticked.
  "/watch": `<form aria-label="New watch"><label>Name <input name="name" required></label><label><input type="checkbox" name="pump" value="North"> North</label><label><input type="checkbox" name="pump" value="South"> South</label><button>Add</button></form><p role="status"></p><script>
const form = document.querySelector("form");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  if (!data.pump) return;
  await fetch("/api/watch", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was sent";
});
</script>`,
  // It goes out whatever is empty.
  "/loose": sending("New rope", "true"),
  // It says at the name that it is missing, and nothing of the place.
  "/named": sending("New hook", "mark(!data.name) && data.name"),
  // It does not go out as long as something is missing, and does not say which field it is.
  "/held": sending("New buoy", 'say(data.name && data.place ? "" : "Something is missing.")'),
  // A form whose button works with a script of its own.
  "/setup": `<form aria-label="Setup"><label>Address <input name="address"></label><button type="button" id="row">Add a row</button><button type="button" id="save">Save</button></form><p role="status"></p><script>
document.querySelector("#save").addEventListener("click", async () => {
  await fetch("/api/setup", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(document.querySelector("form")))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was saved";
});
</script>`,
  // The button stands below the form, and there is one in it that only adds to it.
  "/sheet": `<form aria-label="Sheet"><label>Head <input name="head"></label><button type="button">Add a row</button></form><div><button type="button" id="publish">Publish</button></div><p role="status"></p><script>
document.querySelector("#publish").addEventListener("click", async () => {
  await fetch("/api/sheet", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(document.querySelector("form")))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It is out";
});
</script>`,
  // Two buttons have one name, and each opens a form of its own. The second one has only a tick that is drawn.
  "/twice": `<h2>Name</h2><button data-of="name">Edit</button><h2>Pump</h2><button data-of="pump">Edit</button><p role="status"></p>
<dialog aria-label="Edit name"><form id="name"><label>Name <input name="name"></label><button>Save</button></form></dialog>
<dialog aria-label="Edit pump"><form id="pump"><div role="radiogroup" aria-label="Pump"><label><span role="radio" aria-checked="true" tabindex="0">o</span> North</label> <label><span role="radio" aria-checked="false" tabindex="-1">o</span> South</label></div></form><button form="pump">Save</button></dialog><script>
for (const one of document.querySelectorAll("[data-of]")) one.addEventListener("click", () => document.getElementById(one.dataset.of).closest("dialog").showModal());
for (const one of document.querySelectorAll("[role=radio]")) one.addEventListener("click", () => {
  for (const it of document.querySelectorAll("[role=radio]")) it.setAttribute("aria-checked", it === one);
});
for (const form of document.querySelectorAll("form")) form.addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/" + form.id, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ [form.id]: "new" }) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was saved";
});
</script>`,
  // The same button changes a rule, and what a rule has depends on its kind. A member stands in a row of the form.
  "/rules": `<p id="of"></p><button id="edit">Edit</button><p role="status"></p><dialog><form><div id="fields"></div><button>Save</button></form></dialog><script>
const of = new URLSearchParams(location.search).get("of") ?? "";
const kinds = {
  "r-10001a": ["Edit pump", '<label>Name <input name="name"></label><table><tbody><tr><td>Anna</td><td><select name="may" aria-label="What Anna may do"><option>Look</option><option>Change</option></select></td></tr><tr><td>Ben</td><td><select name="ben" aria-label="What Ben may do"><option>Look</option><option>Change</option></select></td></tr></tbody></table>'],
  "r-20002b": ["Edit call", '<label>Address <input name="address"></label>'],
};
const [title, fields] = kinds[of] ?? ["Edit", ""];
document.querySelector("#of").textContent = "Rule " + title;
const dialog = document.querySelector("dialog");
dialog.setAttribute("aria-label", title);
document.querySelector("#fields").innerHTML = fields;
document.querySelector("#edit").addEventListener("click", () => dialog.showModal());
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/rules", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was saved";
});
</script>`,
  // Both records have the same form, and each can take a field more. The button for it is the same too.
  "/locker": `<button id="edit">Edit</button><p role="status"></p><dialog><form><label>Name <input name="name"></label><div id="more"></div><button type="button" id="add">Add a field</button><button>Save</button></form></dialog><script>
const title = { "k-10001a": "Edit rope", "k-20002b": "Edit lamp" }[new URLSearchParams(location.search).get("of")] ?? "Edit";
document.querySelector("h1").textContent = title.slice(5);
const dialog = document.querySelector("dialog");
dialog.setAttribute("aria-label", title);
document.querySelector("#edit").addEventListener("click", () => dialog.showModal());
document.querySelector("#add").addEventListener("click", () => { document.querySelector("#more").innerHTML = '<label>Field <input name="field"></label><label>Value <input name="value"></label>'; });
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/locker", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was saved";
});
</script>`,
  // The menu has an entry for the group that is chosen, and only then.
  "/crates": `<label>Group <select id="group"><option value="">All</option><option value="g1">Rope</option><option value="g2">Lamp</option></select></label><button id="more" aria-haspopup="menu" aria-expanded="false">More</button><div role="menu" hidden></div><ul></ul><p role="status"></p><dialog><form><label>Name <input name="name"></label><button>Save</button></form></dialog><script>
const [group, more, menu, dialog] = ["#group", "#more", "[role=menu]", "dialog"].map((one) => document.querySelector(one));
const all = { g1: ["Crate one"], g2: ["Crate two", "Crate three"] };
const nameOf = () => group.selectedOptions[0].text;
const draw = () => { document.querySelector("ul").innerHTML = Object.entries(all).filter(([one]) => !group.value || one === group.value).flatMap(([, them]) => them).map((one) => "<li>" + one + "</li>").join(""); };
group.addEventListener("change", () => {
  const to = new URL(location);
  if (group.value) to.searchParams.set("in", group.value); else to.searchParams.delete("in");
  history.replaceState(null, "", to);
  draw();
});
const open = (is) => { menu.hidden = !is; more.setAttribute("aria-expanded", is); };
more.addEventListener("click", () => {
  menu.innerHTML = '<div role="menuitem" tabindex="-1">Count them</div>' + (group.value ? '<div role="menuitem" tabindex="-1">Edit ' + nameOf() + "</div>" : "");
  open(menu.hidden);
});
document.addEventListener("keydown", ({ key }) => { if (key === "Escape") open(false); });
menu.addEventListener("click", ({ target }) => {
  open(false);
  if (!target.textContent.startsWith("Edit")) return;
  dialog.setAttribute("aria-label", target.textContent);
  dialog.showModal();
});
document.querySelector("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/crates", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(new FormData(event.target))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was saved";
});
draw();
</script>`,
  // One form with a part of its own in it, which has another button.
  "/depot": `<form aria-label="Edit depot"><label>Name <input name="name"></label><section><h2>Who may come in</h2><div><label>Person <input name="person"></label><label>Until <input name="until"></label></div><button type="button" id="allow">Allow</button></section><button type="button">Add a gate</button><button>Save</button></form><p role="status"></p><script>
const send = async (at, method, ...names) => {
  const data = new FormData(document.querySelector("form"));
  await fetch(at, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(names.map((one) => [one, data.get(one)]))) }).catch(() => undefined);
  document.querySelector("[role=status]").textContent = "It was done";
};
document.querySelector("#allow").addEventListener("click", () => send("/api/allow", "POST", "person", "until"));
document.querySelector("form").addEventListener("submit", (event) => { event.preventDefault(); send("/api/depot", "PATCH", "name"); });
</script>`,
  // It sends whoever is signed in further.
  "/gate": `<p>A moment</p><script>history.replaceState(null, "", "/log"); document.querySelector("p").textContent = "You are in";</script>`,
  // Buttons that lead somewhere with a script.
  "/help": `<button id="book">Handbook</button><button id="file">Take it along</button><button id="gate">Go in</button><p>Help</p><script>
document.querySelector("#gate").addEventListener("click", () => location.assign("/gate"));
document.querySelector("#book").addEventListener("click", () => window.open("https://handbook.example.org/start", "_blank", "noopener"));
document.querySelector("#file").addEventListener("click", () => {
  const link = Object.assign(document.createElement("a"), { href: "/api/help/file", download: "help.txt" });
  document.body.append(link);
  link.click();
  link.remove();
});
</script>`,
};

const page = (at: string, isAlone: boolean) => {
  const form = forms[at];
  const title = `Form ${at.slice(1)}`;
  const all = isAlone ? [] : Object.keys(forms);
  const links = all.map((one) => `<a href="${one}">${one.slice(1)}</a>`);
  // The button that opens the form has the name of the one that sends it, as most do.
  if (at === "/open")
    return `<!doctype html><html lang="en"><title>Crates</title><main><h1>Crates</h1><button id="add">Add crate</button><p role="status"></p><dialog aria-label="Add crate"><form method="dialog"><label>Name <input name="name"></label><fieldset><legend>Kind</legend><label><input type="radio" name="kind" value="wood" checked> Wood</label><label><input type="radio" name="kind" value="tin"> Tin</label></fieldset><label>Place <select name="place"><option>Quay</option><option>Yard</option></select></label><button disabled>Add crate</button></form></dialog></main><script>
const [dialog, form] = ["dialog", "form"].map((one) => document.querySelector(one));
document.querySelector("#add").addEventListener("click", () => dialog.showModal());
form.addEventListener("input", () => { form.querySelector("button").disabled = !form.elements.name.value; });
form.addEventListener("submit", () => {
  const { name, kind, place } = Object.fromEntries(new FormData(form));
  document.querySelector("[role=status]").textContent = [name, kind, place].join(" of ");
});
</script></html>`;
  const other = others[at];
  if (other)
    return `<!doctype html><html lang="en"><title>${title}</title><main><h1>${title}</h1>${other}</main></html>`;
  if (!form)
    return `<!doctype html><html lang="en"><title>Forms</title><nav aria-label="Areas">${at.startsWith("/quay") ? "Quays" : "Forms"}</nav><main><h1>Forms</h1><nav>${links.join(" ")}</nav></main></html>`;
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

/** A server with these forms, as long as the work goes on. Nothing leads to any of them when a page is looked at alone. */
export async function formsServed<Result>(
  root: string,
  work: (url: string) => Promise<Result>,
  { isAlone = false } = {},
) {
  mkdirSync(join(root, ".livery"), { recursive: true });
  writeFileSync(
    join(root, ".livery/project.json"),
    JSON.stringify({ writes: ["GET /api/found/users"] }),
  );
  const server = createServer((request, response) => {
    const at = new URL(request.url ?? "/", "http://forms").pathname;
    if (at.startsWith("/api/")) {
      const answer = () => response.end(at === "/api/found/users" ? '["anna"]' : "{}");
      if (at === "/api/log") setTimeout(answer, 1500);
      else answer();
      return;
    }
    response.writeHead(at === "/" || at === "/open" || at in forms || at in others ? 200 : 404, {
      "content-type": "text/html",
    });
    response.end(page(at, isAlone));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
