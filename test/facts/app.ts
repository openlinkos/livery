import { createServer } from "node:http";
import type { AddressInfo } from "node:net";

/** What one of the pages does not show any more. */
export type Lost =
  | "state on the list"
  | "valves on the list"
  | "name below the list"
  | "litres beside the code"
  | "limit beside the level"
  | "limit for everybody but those who listen"
  | "keeper in the menu, on every other page"
  | "what a key says itself"
  | "where a spare key is"
  | "the pages of a long log"
  | "litres beside the clock"
  | "litres in the odd lines"
  | "the total of the checks"
  | "the gate and the tanks outside a menu"
  | "maker on the page of a pump";

export interface Look {
  /** The same facts in other elements, in another order and with other words around them. */
  isNew?: boolean;
  lost?: Lost[];
  /** The server writes its pages itself, and gives its data to nobody. */
  isWritten?: boolean;
}

interface Pump {
  id: string;
  name: string;
  state: string;
  litres: number;
  valves: number;
  seen: string;
  maker: string;
  /** No page shows it. */
  batch: string;
}
/** Each value stands twice: as litres of the one and as valves of the other. When the states change places, the same words are there. */
const pumps: Pump[] = [
  {
    id: "P-101",
    name: "North pump",
    state: "running",
    litres: 350,
    valves: 420,
    seen: "2026-03-04T08:15:00Z",
    maker: "Harbour Works",
    batch: "Batch of May",
  },
  {
    id: "P-102",
    name: "South pump",
    state: "stopped",
    litres: 420,
    valves: 350,
    seen: "2026-03-04T21:40:00Z",
    maker: "Skerry and Sons",
    batch: "Batch of June",
  },
];

const lookOf = (isNew: boolean) =>
  isNew
    ? { tag: "dl", one: "dt", two: "dd", around: "div", by: -1 }
    : { tag: "section", one: "span", two: "b", around: "p", by: 1 };
const script = ({ isNew = false, lost = [] }: Look) => `
const main = document.querySelector("main");
const at = location.pathname;
const has = (one) => !${JSON.stringify(lost)}.includes(one);
const ask = async (path) => (await fetch(path)).json();
const { tag, one: first, two: second, around, by } = ${JSON.stringify(lookOf(isNew))};
/** Facts with their labels, some of them left out. */
const facts = (all) => {
  const own = all.filter(([, , is = true]) => is).map(([label, value]) => \`<\${around}><\${first}>\${label}</\${first}> <\${second}>\${value}</\${second}></\${around}>\`);
  return "<" + tag + ">" + (by < 0 ? own.reverse() : own).join("") + "</" + tag + ">";
};
const { words: labels, languages } = await ask("/api/words");
const { me } = await ask("/api/me");
const isOther = ["/code", "/lines", "/odd"].includes(at);
if (has("keeper in the menu, on every other page") || !isOther)
  document.querySelector("nav").insertAdjacentHTML("beforeend", "<b>" + me.name + "</b> <b>" + me.shift + "</b>");
const letters = () => [...crypto.getRandomValues(new Uint8Array(16))].map((one) => String.fromCharCode(97 + (one % 26)));
if (at === "/") {
  const { pumps, total } = await ask("/api/pumps");
  main.innerHTML = "<h1>" + labels["pumps.title"] + "</h1><p>" + total + " in all</p><ul>" + pumps.map((one) => \`<li><a href="/pumps/\${one.id}">\${one.name}</a>\${facts([
    ["State", one.state, has("state on the list")],
    ["Litres", one.litres],
    ["Valves", one.valves, has("valves on the list")],
  ])}</li>\`).join("") + "</ul>" + (has("name below the list") ? "<p>First: <i>" + pumps[0].name + "</i></p>" : "");
} else if (at.startsWith("/pumps/")) {
  const { pump } = await ask("/api" + at);
  main.innerHTML = "<h1>" + pump.name + "</h1>" + facts([
    ["Maker", pump.maker, has("maker on the page of a pump")],
    ["Seen to at", pump.seen.slice(11, 16)],
  ]);
} else if (at === "/code") {
  // Another code whenever somebody comes, letter by letter, and the time to the thousandth.
  const { pumps } = await ask("/api/pumps");
  main.innerHTML = "<h1>Code</h1>" + (me.kind === "person" ? "<p>Tell nobody</p>" : "") + "<p>" + letters().map((one) => "<span>" + one + "</span>").join("") + "</p><p>" + Math.random() + "</p><p>" + new Date().toISOString() + "</p>" +
    facts([["Pump", pumps[0].name], ["Litres", pumps[0].litres, has("litres beside the code")]]);
} else if (at === "/gauges") {
  // The server measures anew for every answer.
  const { gauges } = await ask("/api/gauges");
  const isSeen = has("limit for everybody but those who listen");
  main.innerHTML = "<h1>Gauges</h1>" + gauges.map((one) => "<h2>" + one.name + "</h2>" + facts([
    ["Level", one.level],
    ["Limit", one.limit, has("limit beside the level") && isSeen],
  ])).join("") + (isSeen ? "" : '<div class=heard><table><tr>' + gauges.map((one) => "<td>" + one.limit + "</td>").join("") + "</tr></table></div>");
} else if (at === "/checks") {
  // Each of the two moments counts only beside the other. When both move on, the page is the same.
  // Another number is as large as the total, so nobody can tell which of them an interface counts itself.
  const { checks, total } = await ask("/api/checks");
  main.innerHTML = "<h1>Checks</h1><p>" + (has("the total of the checks") ? total : checks.length) + " in all</p>" + facts(checks.map((one) => [one.name, one.at >= one.added ? "Checked" : "Not yet"]));
} else if (at === "/keys") {
  // Something follows from each field, whether the field itself stands there or not.
  const { keys, count } = await ask("/api/keys");
  const isSaid = has("what a key says itself");
  // The number comes with the keys, and the new interface counts them itself.
  main.innerHTML = "<h1>Keys</h1><p>" + (${isNew} ? keys.length : count) + " on the board</p>" + keys.map((one) => facts([
    ["Owner", one.owner, isSaid],
    ["Turns", one.turns, isSaid],
    ["Metal", one.metal, isSaid],
    ["Known", ["Ida Holm", "Jon Berg"].includes(one.owner) ? "Yes" : "No"],
    ["Wear", one.turns === 12 ? "Fine" : "Worn"],
    ["Colour", { brass: "Yellow", steel: "Grey" }[one.metal]],
    ["Place", one.spare ? "In the drawer" : "In use", has("where a spare key is")],
  ])).join("");
} else if (at === "/yard") {
  // Whoever has another yard gets no word of it. What was is only said beside what is.
  const { yard } = await ask("/api/yard");
  const { now, before } = yard;
  const isOpen = has("the gate and the tanks outside a menu");
  main.innerHTML = me.yard !== "north" ? "<h1>Not for you</h1>" : "<h1>Yard</h1>" + (isOpen ? "" : "<button aria-haspopup=menu aria-expanded=false>More</button><div role=menu hidden>Gate " + yard.gate + " <b>" + yard.tanks + " tanks</b></div>") + facts([
    ["Tanks", yard.tanks, isOpen],
    ["Trucks", now === before ? "As many as before" : "Not as many as before"],
    ["Gate", yard.gate, isOpen],
    // The interface has a word of its own for it. Only for one that it does not know it says something else.
    ["Mood", { calm: "Quiet" }[yard.mood] ?? (${isNew} ? "Not known" : yard.mood)],
    ...["Fence", "Lamps", "Doors", "Tools", "Ropes", "Pipes"].map((one) => [one, "Here"]),
  ]);
  const more = main.querySelector("button");
  const open = (is) => { more.nextSibling.hidden = !is; more.setAttribute("aria-expanded", is); };
  more?.addEventListener("click", () => open(more.nextSibling.hidden));
  addEventListener("keydown", (event) => { if (more && event.key === "Escape") open(false); });
} else if (at === "/settings") {
  // A box that is drawn by the browser, or by a sign before its label.
  const { settings } = await ask("/api/settings");
  main.innerHTML = "<h1>Settings</h1><form><label class=box><input type=checkbox" + (settings.quiet ? " checked" : "") + "> Quiet at night</label></form><p>" + languages.map((one) => one.label).join(", ") + "</p>" +
    // The figure rolls to its place, and says itself only to those who listen.
    // With a longer log there would be pages to turn. No number stands there as it is.
    (settings.entries > 100 && has("the pages of a long log") ? "<p>1 to 100 of " + settings.entries + "</p>" : "") +
    '<p class=figure data-to="' + settings.limit + '"><i>0 1 2 3 4 5 6 7 8 9</i><span class=heard>' + settings.limit + "</span></p>";
} else if (at === "/odd") {
  // Nothing holds this number still. One fact stands in the same words with it, and another in lines that come and go.
  const { pumps } = await ask("/api/pumps");
  const moment = Math.floor(performance.timeOrigin);
  main.innerHTML = "<h1>Odd</h1><p>" + pumps[1].name + " at " + moment + (has("litres beside the clock") ? " with " + pumps[1].litres + " l" : "") + "</p>";
} else if (at === "/lines") {
  const { pumps } = await ask("/api/pumps");
  // Two visits one after the other never have as many lines. By chance they would now and then, and then the page stands still.
  const { visit } = await import("/visit.js");
  const many = ((visit * 7) % 97) + 1;
  main.innerHTML = "<h1>Lines</h1><p>" + pumps[1].name + "</p><div>" + Array.from({ length: many }, (_, at) => "<i>" + (has("litres in the odd lines") ? pumps[1].litres : "none") + "</i> ").join("") + "</div>";
} else main.innerHTML = "<h1>There is no such page</h1>";
`;

const frame = (body: string) =>
  `<!doctype html><html lang="en"><title>Station</title><meta name="viewport" content="width=device-width"><style>a { min-height: 24px } nav { display: flex; gap: 16px } .box input { appearance: none; width: 16px; height: 16px } .box input:checked::after { content: "x" } .heard { position: absolute; width: 1px; height: 1px; overflow: hidden }</style><nav><a href="/">Pumps</a> <a href="/code">Code</a> <a href="/gauges">Gauges</a> <a href="/odd">Odd</a> <a href="/lines">Lines</a> <a href="/settings">Settings</a> <a href="/checks">Checks</a> <a href="/keys">Keys</a> <a href="/yard">Yard</a></nav>${body}</html>`;

/** The same station from a server that writes the pages: a table, and one number that is another one each time. */
const written = ({ isNew = false, lost = [] }: Look, count: number) => {
  const has = (one: Lost) => !lost.includes(one);
  const heads = ["Pump", "State", "Litres", ...(has("valves on the list") ? ["Valves"] : [])];
  const row = (one: Pump) => [
    `<a href="/pumps/${one.id}">${one.name}</a>`,
    `Is ${one.state}`,
    `${one.litres} l`,
    ...(has("valves on the list") ? [`${one.valves} l`] : []),
  ];
  return frame(
    `<main><h1>Pumps</h1><table><thead><tr>${heads.map((one) => `<th scope="col">${one}</th>`).join("")}</tr></thead><tbody>${pumps
      .map(
        (one) =>
          `<tr>${row(one)
            .map((it) => `<td>${it}</td>`)
            .join("")}</tr>`,
      )
      .join("")}</tbody></table><dl><dt>Seen</dt><dd>${1000 + count} times</dd><dt>Maker</dt><dd>${
      has("maker on the page of a pump") ? "Harbour Works" : "Unknown"
    }</dd></dl>${isNew ? "<p>New</p>" : ""}</main>`,
  );
};

/** A server with this interface, as long as the work goes on. */
export async function station<Result>(look: Look, work: (url: string) => Promise<Result>) {
  let count = 0;
  let visits = 0;
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? "/", "http://localhost").pathname;
    const say = (type: string, text: string, status = 200) =>
      response.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" }).end(text);
    const json = (value: unknown) => say("application/json", JSON.stringify(value));
    count++;
    if (look.isWritten)
      return say(
        "text/html",
        path === "/" ? written(look, count) : frame("<main><h1>Help</h1></main>"),
      );
    if (path === "/api/pumps") return json({ pumps, total: pumps.length });
    if (path.startsWith("/api/pumps/"))
      return json({ pump: pumps.find((one) => path.endsWith(`/${one.id}`)) });
    if (path === "/api/me")
      return json({
        me: { name: "Ida Holm", shift: "Early shift", kind: "person", yard: "north" },
      });
    if (path === "/api/yard")
      return json({
        yard: { tanks: 7, now: 0, before: 0, gate: "Open until ten", rent: 40, mood: "calm" },
      });
    if (path === "/api/settings") return json({ settings: { quiet: true, limit: 4, entries: 90 } });
    if (path === "/api/keys")
      return json({
        keys: [
          { owner: "Ida Holm", turns: 12, metal: "brass", spare: true },
          { owner: "Jon Berg", turns: 12, metal: "steel", spare: false },
        ],
        count: 2,
      });
    if (path === "/api/checks")
      return json({
        checks: ["First check", "Second check"].map((name) => ({
          name,
          added: "2026-03-04T08:00:00Z",
          at: "2026-03-04T08:00:00Z",
        })),
        total: 2,
        due: 2,
      });
    // The words of the interface come from the server too, and they are no data.
    if (path === "/api/words")
      return json({
        languages: [
          { code: "en", label: "English" },
          { code: "da", label: "Danish" },
        ],
        language: "en",
        words: Object.fromEntries([
          ["pumps.title", "Pumps"],
          ...Array.from({ length: 120 }, (_, at) => [`other.${at}`, `Words ${at}`]),
        ]),
      });
    if (path === "/api/gauges")
      return json({
        gauges: ["Inner", "Outer"].map((one, at) => ({
          name: `${one} gauge`,
          level: 100 + ((count * 7 + at * 13) % 97),
          limit: 260 + at,
        })),
      });
    // What a script says is not held still, as an answer is.
    if (path === "/visit.js") return say("text/javascript", `export const visit = ${++visits};`);
    return say("text/html", frame(`<main></main><script type="module">${script(look)}</script>`));
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  try {
    return await work(`http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}
