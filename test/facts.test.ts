import { execFile } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { type Browser, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { canOn, readPage, takeCensus } from "../cli/src/census.ts";
import { compareAll } from "../cli/src/compare.ts";
import { type Facts, halvesFor } from "../cli/src/facts.ts";
import { type Gathered, gather } from "../cli/src/gather.ts";
import { differing } from "../cli/src/still.ts";
import { type Recorded, summaryOf } from "../cli/src/summary.ts";
import { type Look, station } from "./facts/app.ts";
import { harbour } from "./facts/source.ts";
import { lendPlaywright } from "./record/app.ts";

const minutes = 60_000;
let root: string;
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "livery-facts-"));
  lendPlaywright(root);
});
afterAll(() => rmSync(root, { recursive: true, force: true }));

const gathered = (look: Look, shown?: Facts) =>
  station(look, (url) => gather(root, { url, source: [], style: [], ...(shown && { shown }) }));

/** On which pages of the large window something is read, by its name. */
const readOn = ({ facts }: Gathered, name: string) =>
  facts.facts
    .filter((one) => one.name === name)
    .flatMap((one) => one.words)
    .filter((one) => one.endsWith(" 1440"))
    .map((one) => one.split(" ")[0]);

/** What the comparison says of the facts, each with the pages where it was. */
const compare = (before: Gathered, after: Gathered) => {
  const record = { ...summaryOf(before), flows: [] } as unknown as Recorded;
  return compareAll(record, summaryOf(after), [], after.unpressed)
    .items.filter((one) => one.layer === "facts")
    .map((one) => ({
      state: one.state,
      what: one.what,
      on: [...new Set(one.where.map((it) => it.split(" ")[0]))],
    }))
    .sort((one, other) => one.what.localeCompare(other.what));
};

describe("the data that a page shows", () => {
  let old: Gathered;
  beforeAll(async () => {
    old = await gathered({});
  }, 3 * minutes);
  const at = (name: string) => old.facts.facts.find((one) => one.name === name);
  const settings = ["/settings 1440", "/settings 390"];

  it("is told from what the page changes by itself", () => {
    expect(readOn(old, "pumps: name")).toEqual(["/", "/code", "/lines", "/odd", "/pumps/:one"]);
    // On one page it stands in the same words with a number that nothing holds still.
    expect(readOn(old, "pumps: litres")).toEqual(["/", "/code", "/odd"]);
    expect(readOn(old, "pumps: valves")).toEqual(["/"]);
    expect(readOn(old, "pumps: batch")).toEqual([]);
    expect(readOn(old, "gauges: level")).toEqual(["/gauges"]);
    expect(readOn(old, "gauges: limit")).toEqual(["/gauges"]);
  });

  it("is seen when two records only change places", () => {
    expect(readOn(old, "pumps: state")).toEqual(["/"]);
  });

  it("is seen when it comes from an answer with one record", () => {
    expect(readOn(old, "pumps: maker")).toEqual(["/pumps/:one"]);
    // Only the hour and the minute of it can be read there.
    expect(readOn(old, "pumps: seen")).toEqual(["/pumps/:one"]);
  });

  it("is seen when it only counts beside another field", () => {
    expect(readOn(old, "checks: at")).toEqual(["/checks"]);
    expect(readOn(old, "checks: added")).toEqual(["/checks"]);
  });

  it("is seen beside a field without which the page is another one", () => {
    for (const name of ["me: yard", "yard: tanks", "yard: gate"])
      expect(readOn(old, name)).toEqual(["/yard"]);
    expect(readOn(old, "yard: rent")).toEqual([]);
  });

  it("is seen when another one that is changed alike would hide it", () => {
    expect(readOn(old, "yard: now")).toEqual(["/yard"]);
    expect(readOn(old, "yard: before")).toEqual(["/yard"]);
  });

  it("is no word of the interface, and is known as a sign when no word of it can be seen", () => {
    // Beside the words of the interface stands a list, and that is data.
    expect(
      old.facts.facts.map((one) => one.name).filter((one) => /words|language/.test(one)),
    ).toEqual(["languages: code", "languages: label"]);
    expect(at("languages: label")?.words).toEqual(settings);
    // A box that is ticked, and a figure of which only those who listen get the number.
    expect(at("settings: quiet")).toMatchObject({ words: [], looks: settings });
    expect(at("settings: limit")).toMatchObject({ words: [], looks: settings });
  });

  it(
    "is missed when only those who listen get it, and is said once for the menu",
    async () => {
      const now = await gathered(
        {
          isNew: true,
          lost: [
            "limit for everybody but those who listen",
            "keeper in the menu, on every other page",
          ],
        },
        old.facts,
      );
      expect(compare(old, now).filter((one) => one.state !== "unseen")).toEqual([
        {
          state: "gone",
          what: "gauges: limit is only a sign, a colour or a text for those who listen now, without a word that can be seen",
          on: ["/gauges"],
        },
        {
          state: "elsewhere",
          what: "What stands around the pages, me: name and shift, cannot be read on some of them",
          on: ["/code", "/lines", "/odd"],
        },
      ]);
    },
    3 * minutes,
  );

  it(
    "is all there in an interface that only looks different",
    async () => {
      // The second place of a name is gone, and the name is there.
      const now = await gathered({ isNew: true, lost: ["name below the list"] }, old.facts);
      expect(compare(old, now).filter((one) => one.state !== "unseen")).toEqual([]);
    },
    3 * minutes,
  );

  it(
    "is missed where it is gone, whatever else stands on the page",
    async () => {
      const now = await gathered(
        {
          isNew: true,
          lost: [
            "state on the list",
            "valves on the list",
            "litres beside the code",
            "litres beside the clock",
            "limit beside the level",
            "maker on the page of a pump",
          ],
        },
        old.facts,
      );
      const items = compare(old, now);
      expect(items.filter((one) => one.state !== "unseen")).toEqual(
        expect.arrayContaining([
          { state: "gone", what: "pumps: state and valves cannot be read there", on: ["/"] },
          { state: "elsewhere", what: "pumps: litres cannot be read there", on: ["/code", "/odd"] },
          { state: "gone", what: "gauges: limit cannot be read there", on: ["/gauges"] },
          { state: "gone", what: "pumps: maker cannot be read there", on: ["/pumps/:one"] },
        ]),
      );
      expect(items.filter((one) => one.state !== "unseen")).toHaveLength(4);
    },
    3 * minutes,
  );

  it("has moved only to a page that is known to have shown it nowhere before", () => {
    /** As if the page of a pump did not show the name, or had not been opened at all. */
    const without = (page: string, isOpened: boolean): Gathered => {
      const all = structuredClone(old);
      const isElse = (spot: string) => spot.split(" ")[0] !== page;
      if (!isOpened) all.facts.measured = all.facts.measured.filter(isElse);
      for (const one of all.facts.facts)
        if (!isOpened || one.name === "pumps: name")
          for (const kind of ["words", "own", "looks", "unsure"] as const)
            one[kind] = one[kind].filter(isElse);
      return all;
    };
    const saidOf = (before: Gathered) =>
      compare(before, without("/", true))
        .filter((one) => one.what === "pumps: name cannot be read there")
        .map((one) => one.state);
    expect(saidOf(without("/pumps/:one", true))).toEqual(["moved"]);
    // It can have stood there all the time. Whoever takes that for a move is not asked about the loss.
    expect(saidOf(without("/pumps/:one", false))).toEqual(["elsewhere"]);
  });

  it("is not read where only something else comes or goes with it", () => {
    // The letters and digits around it are other ones each time. None of them says "person".
    expect(at("me: kind")).toMatchObject({ words: ["/code 1440", "/code 390"], own: [] });
    expect(at("settings: entries")).toMatchObject({ words: settings, own: [] });
  });

  it("is not read as it is where the interface has another word for it", () => {
    expect(at("yard: mood")).toMatchObject({ words: ["/yard 1440", "/yard 390"], own: [] });
  });

  it(
    "is not compared when it is a number that only another amount would bring",
    async () => {
      const now = await gathered({ isNew: true, lost: ["the pages of a long log"] }, old.facts);
      expect(compare(old, now)).toContainEqual({
        state: "unseen",
        what: "settings: entries",
        on: ["/settings"],
      });
    },
    3 * minutes,
  );

  it(
    "is there when the interface counts the records itself, if no other number is as large",
    async () => {
      const now = await gathered({ isNew: true, lost: ["the total of the checks"] }, old.facts);
      const items = compare(old, now);
      expect(items.filter((one) => one.on.includes("/keys"))).toEqual([]);
      expect(items.filter((one) => one.on.includes("/checks"))).toEqual([
        { state: "unseen", what: "all checks: total", on: ["/checks"] },
      ]);
    },
    3 * minutes,
  );

  it(
    "is there when it stands in a menu now, and the comparison says so",
    async () => {
      const lost: Look["lost"] = ["the gate and the tanks outside a menu"];
      const now = await gathered({ isNew: true, lost }, old.facts);
      expect(compare(old, now).filter((one) => one.on.includes("/yard"))).toEqual([]);
      const record = { ...summaryOf(old), flows: [] } as unknown as Recorded;
      expect(compareAll(record, summaryOf(now), []).differences).toContainEqual(
        "yard: gate and yard: tanks are in a menu or a list on /yard now, and were on the page",
      );
    },
    3 * minutes,
  );

  it(
    "is not there when only something that follows from it is",
    async () => {
      const now = await gathered(
        {
          isNew: true,
          lost: ["what a key says itself", "where a spare key is"],
        },
        old.facts,
      );
      expect(compare(old, now).filter((one) => one.on.includes("/keys"))).toEqual([
        // The colour can be another way to say the metal, or not. Nobody but a person knows that.
        { state: "unseen", what: "keys: metal", on: ["/keys"] },
        { state: "gone", what: "keys: owner and turns cannot be read there", on: ["/keys"] },
        // Nobody has ever read "true" there.
        {
          state: "gone",
          what: "What the page says because of keys: spare is not there any more",
          on: ["/keys"],
        },
      ]);
    },
    3 * minutes,
  );

  it(
    "is not compared where nobody can tell",
    async () => {
      // Its lines come and go, and nobody can hold them still.
      expect(readOn(old, "pumps: litres")).not.toContain("/lines");
      const now = await gathered({ isNew: true, lost: ["litres in the odd lines"] }, old.facts);
      const items = compare(old, now);
      expect(items).toEqual([
        { state: "unseen", what: expect.stringMatching(/pumps: litres,/), on: ["/lines"] },
      ]);
    },
    3 * minutes,
  );
});

describe("the data in the source of an application", () => {
  /** In a process of its own, because Vitest writes the import anew that the page is asked to do. */
  const gatheredAlone = (url: string) =>
    new Promise<Gathered>((done, fail) => {
      const from = pathToFileURL(resolve("cli/src/gather.ts")).href;
      const wishes = JSON.stringify({ url, source: ["src"], style: ["src/ledger"] });
      const work = `import { gather } from ${JSON.stringify(from)};
        process.stdout.write(JSON.stringify(await gather(${JSON.stringify(root)}, ${wishes})));`;
      execFile("node", ["--input-type=module", "--eval", work], (error, stdout) =>
        error ? fail(error) : done(JSON.parse(stdout) as Gathered),
      );
    });

  it.each(["", "/app", "/tools/app"])(
    'is found when the application stands at "%s/"',
    async (base) => {
      const now = await harbour(root, base, gatheredAlone);
      expect(now.facts.facts.map((one) => one.name)).toEqual([
        "boats: berth",
        "boats: crew",
        "boats: name",
      ]);
      expect(now.facts.isInSource).toBe(true);
      expect(readOn(now, "boats: name")).toEqual(["/"]);
      expect(readOn(now, "boats: crew")).toEqual(["/"]);
      expect(readOn(now, "boats: berth")).toEqual([]);
    },
    3 * minutes,
  );
});

describe("many fields that are changed at once", () => {
  it.each([4, 6, 7, 60, 150])("can be told from each other when there are %i", (many) => {
    const { looks, halves } = halvesFor(many);
    expect(halves).toHaveLength(many);
    for (const one of halves) expect(one.size).toBe(looks / 2);
    const all = halves.map((one) => [...one].sort((a, b) => a - b).join());
    expect(new Set(all).size).toBe(many);
    expect(looks).toBeLessThanOrEqual(10);
  });
});

describe("the words of a page whose data nobody gives away", () => {
  let old: Gathered;
  beforeAll(async () => {
    old = await gathered({ isWritten: true });
  }, 3 * minutes);

  it(
    "are all there in an interface that only looks different, but for what changes by itself",
    async () => {
      const now = await gathered({ isWritten: true, isNew: true }, old.facts);
      expect(compare(old, now)).toEqual([{ state: "unseen", what: "Seen", on: ["/"] }]);
    },
    3 * minutes,
  );

  it(
    "are missed when they are gone, and not compared when the same words stand elsewhere",
    async () => {
      const now = await gathered(
        {
          isWritten: true,
          isNew: true,
          lost: ["valves on the list", "maker on the page of a pump"],
        },
        old.facts,
      );
      expect(compare(old, now)).toEqual(
        expect.arrayContaining([
          { state: "gone", what: "Maker cannot be read there", on: ["/"] },
          // 420 and 350 are litres too, and those are still there.
          { state: "unseen", what: expect.stringContaining("Valves"), on: ["/"] },
        ]),
      );
    },
    3 * minutes,
  );
});

describe("one page", () => {
  let browser: Browser;
  let page: Page;
  beforeAll(async () => {
    browser = await chromium.launch();
    page = await browser.newPage();
  });
  afterAll(() => browser.close());
  const countsOf = async (html: string) => {
    await page.setContent(`<base href="http://station.test/">${html}`);
    const { counts } = await page.evaluate(takeCensus, []);
    return counts.map((one) => `${one.label} ${one.value}`);
  };

  it("says how many there are before or after the word", async () => {
    expect(
      await countsOf(`<main>
        <button><span>Firing</span> <strong>1</strong></button><button><b>0</b> <span>Muted</span></button>
        <a href="/late">Late<small>7</small></a><a href="/closed">Closed (3)</a><h2>Paid <span>12</span></h2>
        <dl><dt>Lost</dt><dd><a href="/lost">4</a></dd></dl>
      </main>`),
    ).toEqual(["Firing 1", "Muted 0", "Late 7", "Closed 3", "Paid 12", "Lost 4"]);
  });

  it("does not take the number in a name, a period or a change for how many there are", async () => {
    expect(
      await countsOf(`<main>
        <h2>Edit web-1</h2><a href="/web-1">web-1</a><button>v2</button><button>24 hours</button>
        <a href="/visits">Visits <span>↓</span> <span>1</span></a>
      </main>`),
    ).toEqual([]);
  });

  it("does not take the pages beside a list in the menu for other records", async () => {
    // The application stands below /work, so that the address of its list has two parts.
    await page.route("http://station.test/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<nav>${["pumps", "keys", "gauges", "checks"].map((one) => `<a href="/work/${one}">${one}</a> `).join("")}</nav>
          <main><h1>Pumps</h1><table><thead><tr><th><button>Name</button></th></tr></thead><tbody><tr><td><a href="/work/pumps/north">North</a></td></tr></tbody></table><button>Next page</button></main>`,
      }),
    );
    await page.goto("http://station.test/work/pumps");
    const { can } = await page.evaluate(takeCensus, []);
    expect(canOn(can, false)).toEqual(["list.sort"]);
    // The same around an open record: more of its kind, the next one, and a small table of its parts.
    expect(canOn(can, true)).toEqual(["list.beside", "object.next", "object.parts-sort"]);
  });

  it("leaves the list that lies under a dialog to the page of the list", async () => {
    const row = (name: string) =>
      `<tr><td><input type="checkbox" aria-label="${name}"></td><td><a href="/pumps/${name}">${name}</a></td><td><button>Stop</button></td></tr>`;
    await page.setContent(`<base href="http://station.test/"><nav><a href="/late">Late<small>7</small></a></nav>
      <main><h1>Pumps</h1><input type="search" aria-label="Search pumps"><button><b>2</b> <span>Running</span></button>
        <table><thead><tr><th></th><th><button>Name</button></th><th></th></tr></thead><tbody>${row("north")}${row("south")}</tbody></table></main>
      <dialog aria-label="Add pump"><form><label>Litres <input value="350"></label><button>Add</button></form></dialog>`);
    const list = await page.evaluate(takeCensus, []);
    expect(list.can).toEqual(["list.row-act", "list.search", "list.sort", "list.tick"]);
    expect(list.counts.map((one) => one.label)).toEqual(["Late", "Running"]);

    // The browser keeps everybody out of what lies under it, and no attribute says so.
    await page.evaluate(() => document.querySelector("dialog")?.showModal());
    const { can, counts, rows, fields, forms } = await page.evaluate(takeCensus, []);
    expect({ can, counts, rows }).toEqual({ can: [], counts: [], rows: [] });
    expect(fields.map((one) => one.label)).toEqual(["Litres"]);
    expect(forms.map((one) => one.title)).toEqual(["Add pump"]);
    const { words } = await page.evaluate(readPage, false);
    expect(words).toEqual(["Litres", "350", "Add"]);
  });

  it("does not take a tick box for a search because of the name beside it", async () => {
    await page.setContent(`<main><h1>Add checks</h1><form>
      <label><input type="checkbox"> Search</label> <label><input type="checkbox"> Shop</label><button>Add</button>
    </form></main>`);
    const { can, fields } = await page.evaluate(takeCensus, []);
    expect(can).toEqual([]);
    expect(fields.map((one) => one.label)).toEqual(["Search", "Shop"]);
  });

  it("finds what copies, however a menu is made", async () => {
    const inMenu = (entry: string) => `<main><h1>North</h1><button>More</button></main>
      <div role="menu">${entry}</div>`;
    for (const html of [
      "<main><h1>North</h1><button>Copy the address</button></main>",
      inMenu("<button role=menuitem>Copy the address</button>"),
      inMenu("<div role=menuitem tabindex=0>Copy the address</div>"),
    ]) {
      await page.setContent(html);
      expect((await page.evaluate(takeCensus, [])).can).toEqual(["object.copy"]);
    }
    await page.setContent(
      `<nav><button>Copy the address</button></nav>${inMenu("<div role=menuitem>Stop</div>")}`,
    );
    expect((await page.evaluate(takeCensus, [])).can).toEqual([]);
  });

  it("sees that a number stands beside another word, and that rows have only changed places", async () => {
    const wordsOf = async (html: string) => {
      await page.setContent(`<main>${html}</main>`);
      return page.evaluate(readPage, false);
    };
    const heads = (...all: [string, number][]) =>
      all.map(([name, many]) => `<h2><span>${name}</span> <b>${many}</b></h2>`).join("");
    const before = await wordsOf(heads(["Failed", 0], ["Running", 9]));
    const after = await wordsOf(heads(["Failed", 9], ["Running", 0]));
    expect(differing(before, after, "words")).toEqual([
      "-Failed 0",
      "-Running 9",
      "+Failed 9",
      "+Running 0",
    ]);

    const row = (name: string, many: number, state: string) =>
      `<li><b>${many}</b> <a href="/${name}">${name}</a> <i>${state}</i></li>`;
    const [north, south] = [row("North", 3, "runs"), row("South", 4, "rests")];
    expect(differing(await wordsOf(north + south), await wordsOf(south + north), "words")).toEqual(
      [],
    );
  });

  it("does not show what stands in a table for those who listen", async () => {
    await page.setContent(`<main><p>Seen</p>
      <table style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0, 0, 0, 0)"><tr><td>Heard</td></tr></table>
    </main>`);
    const { words, looks } = await page.evaluate(readPage, false);
    expect(words).toEqual(["Seen"]);
    expect(looks).toContain("heard Heard");
  });
});
