import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Compared, compareAll, compareWiring } from "../cli/src/compare.ts";
import type { Facts } from "../cli/src/facts.ts";
import { type Gathered, gather } from "../cli/src/gather.ts";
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

/** A page that has much to do all the time, so that everything on it takes longer. */
const busy =
  "<script>setInterval(() => { const end = performance.now() + 120; while (performance.now() < end); }, 130)</script>";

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
        return documentOf({ name: "logs", body: path === slow ? list + busy : list });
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
      expect(form?.effect?.to).toMatch(/^\/logs\?from=[^&]+&to=[^&]+$/);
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
  const look = (says: Says, boats: Boats, shown?: Facts) => {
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
            if (now === ${boats.now} && before !== ${boats.before}) {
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
      const { facts } = await look("when it is another number", same);
      const before = facts.facts.find((one) => one.name === "boats: before");
      expect(before?.words).toEqual(["/ 1440", "/ 390"]);
      expect(before?.own).toEqual([]);
    },
    4 * minutes,
  );
});
