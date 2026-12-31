import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkProject } from "../cli/src/check-project.ts";
import { type Compared, compareAll, compareWiring } from "../cli/src/compare.ts";
import type { Facts } from "../cli/src/facts.ts";
import { FirstAnswers } from "../cli/src/firsts.ts";
import { type Gathered, gather } from "../cli/src/gather.ts";
import type { Lock } from "../cli/src/project.ts";
import { type Recorded, type Summary, summaryOf } from "../cli/src/summary.ts";
import { documentOf } from "./check/pages.ts";
import { served } from "./check/served.ts";
import { lendPlaywright } from "./record/app.ts";

/** Two runs on the same build say the same, whatever was ready first. */

const minutes = 60_000;
let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-twice-"));
  lendPlaywright(root);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const wishes = { source: [], style: [] };

/** A page on which it takes long to read how anything is drawn. */
const slowly =
  "<script>{ const real = getComputedStyle; window.getComputedStyle = (...all) => { const end = performance.now() + 4; while (performance.now() < end); return real(...all); }; }</script>";

describe("the filters of a list", () => {
  /** Each filter is written into the address beside those that are there already, and two days are set with a form. */
  const list = `<p>What was done</p>
    <label>Machine <select name="machine"><option value="">All</option><option>North</option></select></label>
    <label>Result <select name="result"><option value="">All</option><option>Failed</option></select></label>
    <label>Time range <select name="range"><option value="">All</option><option>Custom</option></select></label>
    <section></section>
    <script>
      const put = (all) => {
        const now = new URLSearchParams(location.search);
        for (const [name, value] of Object.entries(all)) if (value) now.set(name, value); else now.delete(name);
        history.replaceState(null, "", location.pathname + (now.size ? "?" + now : ""));
      };
      for (const one of document.querySelectorAll("select")) {
        one.value = new URLSearchParams(location.search).get(one.name) ?? "";
        one.onchange = () => {
          if (one.value !== "Custom") return put({ [one.name]: one.value });
          document.querySelector("section").innerHTML = '<h2>Own time</h2><form><label>Start <input name="from"></label> <label>End <input name="to"></label> <button>Apply</button></form>';
          document.querySelector("form").onsubmit = (event) => {
            event.preventDefault();
            put(Object.fromEntries(new FormData(event.target)));
            document.querySelector("section").innerHTML = "";
          };
        };
      }
    </script>`;
  const addresses = ["/logs?from=1&to=2", "/logs?user=ana", "/logs?day=1", "/logs"];
  /** One of the pages is slow. */
  const look = (slow: string) =>
    served(
      (path) => {
        if (path === "/")
          return documentOf({
            name: "start",
            body: addresses.map((one) => `<a href="${one}">${one}</a>`).join(" "),
          });
        if (!addresses.includes(path)) return undefined;
        return documentOf({ name: "logs", body: path === slow ? list + slowly : list });
      },
      (url) => gather(root, { ...wishes, url }),
    );
  const leadsOf = ({ reached }: Gathered) => [...new Set(reached.map((one) => one.to))].sort();

  it(
    "are set on the same page in every run, whichever page is ready first",
    async () => {
      const all = [await look(addresses[0] ?? ""), await look(addresses[1] ?? "")] as const;
      const [first, second] = all.map(leadsOf);
      expect(first).toContain("/logs?machine=North");
      expect(second).toEqual(first);
      const [one, other] = all.map(({ places }) => places.map((it) => `${it.name} ${it.width}`));
      expect(other).toEqual(one);
    },
    4 * minutes,
  );

  it(
    "lead to an address that a form sets",
    async () => {
      const now = summaryOf(await look(""));
      const [form] = now.submits.filter((one) => one.title === "Own time");
      expect(form?.effect?.to).toBe("/logs?from&to");
      const before = (links: Summary["links"]): Summary => ({
        ...now,
        links,
        forms: [],
        submits: [],
      });
      const result: Compared = {
        there: { wiring: 0, flows: 0, facts: 0 },
        items: [],
        differences: [],
      };
      const isThere = (target: string) => {
        result.items.length = 0;
        // Nothing leads there but the form.
        const links = Object.fromEntries(
          Object.entries(now.links).filter(([one]) => !/from/.test(one)),
        );
        compareWiring(before({ [target]: { name: "", on: [] } }), { ...now, links }, result);
        return result.items.length === 0;
      };
      expect(isThere("/logs?from&to")).toBe(true);
      expect(isThere("/logs?from&until")).toBe(false);
    },
    4 * minutes,
  );
});

describe("a row that leaves its list while a comparison goes on", () => {
  it(
    "can still be opened, because every page gets the list as it was at first",
    async () => {
      let asked = 0;
      const { places, notLooked } = await served(
        (path) => {
          // The session ends as soon as the list was read once.
          if (path === "/api/sessions.json")
            return JSON.stringify({ sessions: asked++ === 0 ? [{ id: 7, on: "North" }] : [] });
          if (path !== "/") return undefined;
          return documentOf({
            name: "sessions",
            body: `<ul></ul><div id="menu"></div><script>
              fetch("/api/sessions.json").then((answer) => answer.json()).then(({ sessions }) => {
                document.querySelector("ul").innerHTML = sessions.map(({ on }) => "<li>" + on + ' <button aria-haspopup="menu">Actions for ' + on + "</button></li>").join("");
              });
              document.querySelector("ul").onclick = () => {
                document.getElementById("menu").innerHTML = '<div role="menu"><button role="menuitem">End the session</button></div>';
              };
            </script>`,
          });
        },
        (url) => gather(root, { ...wishes, url, answers: new FirstAnswers([], []).repeating() }),
      );
      expect(places.map((one) => one.name)).toContain('/, after "Actions for North"');
      expect(notLooked).toEqual([]);
    },
    2 * minutes,
  );
});

describe("a number that a page says at some amounts only", () => {
  /** When the page says how many boats there were the day before. */
  type Says = "when it is another number" | "always" | "never" | "from a hundred on";
  const isSaid: Record<Says, string> = {
    "when it is another number": "before !== now",
    always: "true",
    never: "false",
    "from a hundred on": "before >= 100",
  };
  interface Boats {
    now: number;
    before: number;
  }
  const look = (says: Says, boats: Boats, shown?: Facts, hasTide = false) => {
    const asked = new Set<string>();
    return served(
      (path) => {
        if (path === "/api/boats.json") return JSON.stringify({ boats });
        // Something else on the page is another number for one look, just when the day before was changed.
        if (path.startsWith("/tide/")) {
          const tide = asked.has(path) ? 1 : 2;
          asked.add(path);
          return `export const tide = ${tide};`;
        }
        if (path !== "/") return undefined;
        return documentOf({
          name: "boats",
          body: `<p id="now"></p><p id="before"></p><p id="tide">Tide 1</p><script type="module">
            const { boats: { now, before } } = await (await fetch("/api/boats.json")).json();
            document.querySelector("#now").textContent = now + " boats";
            if (${isSaid[says]}) document.querySelector("#before").textContent = "Before: " + before;
            if (${hasTide} && now === ${boats.now} && before !== ${boats.before}) {
              const { tide } = await import("/tide/" + before + ".js");
              document.querySelector("#tide").textContent = "Tide " + tide;
            }
          </script>`,
        });
      },
      (url) => gather(root, { ...wishes, url, ...(shown && { shown }) }),
    );
  };
  const found = (before: Gathered, after: Gathered) =>
    compareAll({ ...summaryOf(before), flows: [] } as unknown as Recorded, summaryOf(after), [])
      .items.filter((one) => one.layer === "facts")
      .map((one) => `${one.state}: ${one.what}`);
  const isLost = ["gone: boats: before cannot be read there"];
  const [apart, same] = [
    { now: 3, before: 5 },
    { now: 5, before: 5 },
  ];

  it(
    "is not lost while it is not said, and is lost where nothing says it any more",
    async () => {
      const before = await look("when it is another number", apart);
      const { facts } = before;
      const own = (name: string) => facts.facts.find((one) => one.name === name)?.own;
      expect(own("boats: before")).toEqual(["/ 1440", "/ 390"]);
      for (const [says, boats, items] of [
        ["when it is another number", apart, []],
        ["when it is another number", same, []],
        ["never", apart, isLost],
        ["never", same, isLost],
      ] as const)
        expect(found(before, await look(says, boats, facts)), `${says} ${boats.now}`).toEqual(
          items,
        );
    },
    4 * minutes,
  );

  it(
    "is lost when the interface before has said it with the same numbers, or when less of it is not said",
    async () => {
      const always = await look("always", same);
      const apartNow = await look("when it is another number", same, always.facts);
      expect(found(always, apartNow)).toEqual(isLost);
      const many = await look("from a hundred on", { now: 3, before: 120 });
      const few = await look("from a hundred on", { now: 3, before: 90 }, many.facts);
      expect(found(many, few)).toEqual(isLost);
    },
    4 * minutes,
  );

  it(
    "is not taken for one that stood there because something else has changed once",
    async () => {
      const { facts } = await look("when it is another number", same, undefined, true);
      const before = facts.facts.find((one) => one.name === "boats: before");
      expect(before?.words).toEqual(["/ 1440", "/ 390"]);
      expect(before?.own).toEqual([]);
    },
    4 * minutes,
  );
});

describe("a check of a page whose parts come at other times in each run", () => {
  const lock: Lock = {
    livery: "",
    origin: "",
    style: "ledger",
    version: "",
    spec: 1,
    sha256: "",
    path: "styles/ledger",
    source: [],
    replaces: [],
    files: {},
  };
  beforeAll(() => {
    mkdirSync(join(root, ".livery"), { recursive: true });
    writeFileSync(join(root, ".livery/project.json"), "{}");
    symlinkSync(join(process.cwd(), "styles"), join(root, "styles"));
  });
  const after = (ms: number) => new Promise((next) => setTimeout(next, ms));
  /** What a check finds on this page when the server takes this long for each of these files. */
  const found = (body: string, files: Record<string, [text: string, late: number]>, css = "") =>
    served(
      async (path) => {
        const [text, late] = files[path] ?? [];
        if (late) await after(late);
        return text ?? (path === "/" ? documentOf({ name: "yard", css, body }) : "");
      },
      async (url) => {
        const { entries } = await checkProject(root, lock, { url, only: ["/"] });
        return [
          ...new Set(entries.map((one) => `${one.rule}: ${one.element} ${one.measured}`)),
        ].sort();
      },
    );

  it(
    "finds what moves when the answers come in either order",
    async () => {
      const body = `<div id="notice"></div><div id="boats"></div><script>
      const say = async (what) => {
        const { text } = await (await fetch("/api/" + what + ".json")).json();
        document.getElementById(what).innerHTML = "<p>" + text + "</p>";
      };
      say("notice");
      say("boats");
    </script>`;
      const look = (notice: number, boats: number) =>
        found(
          body,
          {
            "/api/notice.json": ['{ "text": "The east quay is closed today" }', notice],
            "/api/boats.json": ['{ "text": "Tern and Petrel are in" }', boats],
          },
          "#notice p { margin: 0; height: 120px; }",
        );
      const [one, other] = [await look(0, 600), await look(600, 0)];
      expect(one.join()).toContain("while the page was loading");
      expect(other).toEqual(one);
    },
    4 * minutes,
  );

  it(
    "finds what a script has drawn before its sheet was there, and nothing when it waits for it",
    async () => {
      const bodyThat = (doesWait: boolean) => `<div id="player"></div><script>
      addEventListener("load", () => {
        const sheet = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/player.css" });
        const draw = () => document.head.append(Object.assign(document.createElement("script"), { src: "/player.js" }));
        if (${doesWait}) sheet.onload = draw;
        document.head.append(sheet);
        if (${!doesWait}) draw();
      });
    </script>`;
      // It asks once for the colour of its ground, and keeps it.
      const script = `const it = document.getElementById("player");
      it.innerHTML = "<p>Three boats came in</p>";
      it.firstChild.style.color = getComputedStyle(it).getPropertyValue("--on-player") || "#1a1a1a";`;
      const look = (sheet: number, code: number, doesWait = false) =>
        found(bodyThat(doesWait), {
          "/player.css": ["#player { background: #111; --on-player: #fff; }", sheet],
          "/player.js": [script, code],
        });
      const [one, other] = [await look(0, 600), await look(600, 0)];
      expect(one.join()).toContain("Three boats came in");
      expect(other).toEqual(one);
      expect((await look(600, 0, true)).join()).not.toContain("Three boats came in");
    },
    4 * minutes,
  );

  it(
    "waits for a part that the page shows by itself a moment later",
    async () => {
      const body = `<p id="boats"></p><div id="late"></div><script>
      fetch("/api/boats.json").then((answer) => answer.json()).then(({ text }) => {
        document.getElementById("boats").textContent = text;
      });
      setTimeout(() => {
        document.getElementById("late").innerHTML = "<p class='cut'>Twelve metres of rope</p>";
      }, 700);
    </script>`;
      const look = (boats: number) =>
        found(
          body,
          { "/api/boats.json": ['{ "text": "Tern and Petrel are in" }', boats] },
          ".cut { width: 60px; overflow: hidden; white-space: nowrap; }",
        );
      const [one, other] = [await look(0), await look(1500)];
      expect(one.join()).toContain("Twelve metres of rope");
      expect(other).toEqual(one);
    },
    4 * minutes,
  );
});
