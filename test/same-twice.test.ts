import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Compared, compareWiring } from "../cli/src/compare.ts";
import { type Gathered, gather } from "../cli/src/gather.ts";
import { type Summary, summaryOf } from "../cli/src/summary.ts";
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
