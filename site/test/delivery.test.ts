// What a device has to fetch before it shows a page, and what it shows before a script runs. The
// budgets are for the image, which sends every text packed; Vite's preview sends them as they are.
import { globSync, readFileSync, statSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";
import type { Page } from "playwright";
import { describe, expect, test } from "vitest";
import { type Opened, other, phone, published, quiet, styles, useSite, usual } from "./site.ts";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const open = useSite();

interface Budget {
  /** Everything that the page asks for, itself included, without pictures. */
  readonly files: number;
  /** In kB, packed. */
  readonly scripts: number;
  /** The sheet that the first picture waits for, and all of them. */
  readonly first: number;
  readonly sheets: number;
  readonly fonts: number;
}

/**
 * The first view of each kind of page. A page that needs more has to say why it cannot come later, see
 * README.md. The numbers are what the pages need today and a little more.
 *
 * The site wears a style, and no longer sheets of its own: the whole sheet of the style comes after
 * the first one of the page, and the style has a font for text and one for code. The first page has a
 * product page in it, with a chart. The page about a style shows its charts, tables and controls.
 *
 * The whole sheet of a style has every component in it, on every page, and grows with each of them: by
 * half a kB for the rows of a `Table` that open, and by as much for the areas of an `AppShell`. The
 * five palettes for terminals are 1.4 kB: they are in the sheet, so that the one that somebody has
 * chosen is there on the next page. So `sheets` has 2 kB to spare. The first sheet, which the first picture waits for, has only what the
 * pages of its kind show, and that of a component or of a foundation only what this one page shows.
 *
 * One file has the tables and all forms, and the `Tree` too, which grew by 3 kB: more than a page about
 * a table needs. A file of its own would save them there, and be one more request for every screen of the
 * console, whose pages have a tree in three places. The page about movement reads the interfaces of all
 * components, and those of the `Terminal` are 2 kB more since it finds, pastes and plays back.
 */
const budgets: Readonly<Record<string, Budget>> = {
  "/": { files: 11, scripts: 195, first: 15, sheets: 57, fonts: 65 },
  "/start": { files: 12, scripts: 200, first: 14, sheets: 57, fonts: 65 },
  // Its specimens are controls, and some have a table among them.
  "/foundations": { files: 9, scripts: 190, first: 14, sheets: 55, fonts: 65 },
  "/foundations/colour": { files: 17, scripts: 283, first: 14, sheets: 57, fonts: 65 },
  "/foundations/layout": { files: 18, scripts: 390, first: 15, sheets: 58, fonts: 65 },
  "/patterns": { files: 10, scripts: 196, first: 13, sheets: 55, fonts: 65 },
  "/patterns/empty": { files: 11, scripts: 196, first: 13, sheets: 55, fonts: 65 },
  "/styles": { files: 9, scripts: 190, first: 13, sheets: 55, fonts: 65 },
  [`/styles/${usual.name}`]: { files: 19, scripts: 422, first: 17, sheets: 59, fonts: 65 },
  "/pages/console": { files: 9, scripts: 190, first: 13, sheets: 55, fonts: 65 },
  "/pages/console/overview": { files: 12, scripts: 385, first: 44, sheets: 44, fonts: 65 },
  "/pages/console/machines": { files: 12, scripts: 385, first: 44, sheets: 44, fonts: 65 },
  "/components": { files: 10, scripts: 249, first: 13, sheets: 55, fonts: 65 },
  "/components/button": { files: 12, scripts: 253, first: 13, sheets: 56, fonts: 65 },
  "/components/table": { files: 14, scripts: 395, first: 17, sheets: 60, fonts: 65 },
  "/motion": { files: 14, scripts: 412, first: 20, sheets: 62, fonts: 65 },
  "/spec/tokens": { files: 10, scripts: 195, first: 13, sheets: 55, fonts: 65 },
  "/agents": { files: 10, scripts: 192, first: 13, sheets: 55, fonts: 65 },
  "/changes": { files: 11, scripts: 245, first: 13, sheets: 55, fonts: 65 },
  "/nowhere": { files: 8, scripts: 165, first: 13, sheets: 54, fonts: 65 },
};

const kindOf = (address: string) =>
  ({ js: "scripts", css: "sheets", woff2: "fonts" })[address.split(".").at(-1) ?? ""] ?? "others";

/** What the window itself has fetched until nothing comes any more. */
async function fetched(page: Page): Promise<Budget> {
  await quiet(page);
  const all = await page.evaluate(() =>
    (performance.getEntriesByType("resource") as PerformanceResourceTiming[])
      // A page in the page counts as one. What is in it, its own window has asked for.
      .filter(({ name }) => !/\.(webp|svg|png)$|\/assets\/shots\//.test(name))
      .map(({ name, encodedBodySize }) => ({ name, bytes: encodedBodySize })),
  );
  // The application takes this one away when the page wears another.
  const [, address = ""] =
    /<link rel="stylesheet" href="([^"]*)"/.exec(await (await fetch(page.url())).text()) ?? [];
  const first = all.find(({ name }) => name.endsWith(address))?.bytes ?? 0;
  const sum = (kind: string) =>
    Math.round(
      all.filter(({ name }) => kindOf(name) === kind).reduce((sum, { bytes }) => sum + bytes, 0) /
        1000,
    );
  return {
    files: new Set(all.map(({ name }) => name)).size + 1,
    scripts: sum("scripts"),
    first: Math.round(first / 1000),
    sheets: sum("sheets"),
    fonts: sum("fonts"),
  };
}

/**
 * What a page may ask for in another look than the usual one. Its HTML has the icons of the usual one,
 * so those of the other are a file more, of 13 kB. A screen has one sheet and names it in its HTML,
 * where the browser finds it before any script can say that it is the wrong one.
 */
function inAnother(path: string, { files, scripts, sheets, ...rest }: Budget): Budget {
  const isScreen = /^\/pages\/[^/]+\/./.test(path);
  return {
    ...rest,
    files: files + (isScreen ? 2 : 1),
    scripts: scripts + 15,
    sheets: sheets + (isScreen ? 41 : 0),
  };
}
/** The pages that differ in what they need, for the looks that are chosen. */
const several = ["/", "/start", "/styles", "/components/button", "/pages/console/machines"];

/** A device that has chosen a look before, as `remember` in src/place.ts keeps it. */
const keeping = (style: string) => ({
  storageState: {
    cookies: [],
    origins: [
      {
        origin: new URL(published ?? "http://localhost").origin,
        localStorage: [{ name: "livery-view", value: JSON.stringify({ style }) }],
      },
    ],
  },
});

describe.skipIf(!published)("the first view stays within its budget", () => {
  const over = (is: Budget, may: Budget) =>
    (Object.keys(may) as (keyof Budget)[])
      .filter((key) => is[key] > may[key])
      .map((key) => `${key}: ${is[key]} of ${may[key]}`);

  test.concurrent.each(Object.entries(budgets))("%s", async (path, budget) => {
    await open(path, async ({ page }) => {
      const is = await fetched(page);
      expect(over(is, budget)).toEqual([]);
      // A budget that is far from what a page needs keeps nobody from anything.
      expect(is.scripts, "kB of scripts, in a budget of its size").toBeGreaterThan(
        budget.scripts * 0.75,
      );
    });
  });

  const looks = styles.flatMap(({ name }) =>
    several.flatMap((path) => [
      [path, name, "in the address", `${path}?style=${name}`, {}] as const,
      [path, name, "kept on the device", path, keeping(name)] as const,
    ]),
  );
  test.concurrent.each(looks)("%s in %s, %s", async (path, name, _, address, device) => {
    const budget = budgets[path];
    if (!budget) throw new Error(`${path} has no budget`);
    await open(
      address,
      async ({ page }) => {
        expect(
          over(await fetched(page), name === usual.name ? budget : inAnother(path, budget)),
        ).toEqual([]);
        const [look, fonts] = await page.evaluate(() => [
          document.documentElement.dataset.look,
          performance.getEntriesByType("resource").filter(({ name }) => name.endsWith(".woff2"))
            .length,
        ]);
        expect(look).toBe(name);
        // One for words and one for code. More of them means that a face covers what another has.
        expect(fonts).toBe(2);
      },
      device,
    );
  });

  test.concurrent.each(styles.slice(1))("the page about $name", async ({ name }) => {
    const budget = budgets[`/styles/${usual.name}`] as Budget;
    await open(`/styles/${name}`, async ({ page }) => {
      expect(over(await fetched(page), inAnother("/styles", budget))).toEqual([]);
    });
  });
});

const pages = globSync("{en,zh-CN}/**/*.html", { cwd: dist });
const read = (file: string) => readFileSync(dist + file, "utf8");
const packed = (address: string) => statSync(`${dist}${address}.br`).size;

test("has the words of every page in its HTML", () => {
  expect(pages.length).toBeGreaterThan(300);
  for (const file of pages) {
    const [, body = ""] = /<div id="root"[^>]*>(.*)<\/div>/s.exec(read(file)) ?? [];
    expect(body.replace(/<[^>]*>/g, "").length, `letters in ${file}`).toBeGreaterThan(40);
    // React would put something else there first, and the words after it with a script.
    expect(body, file).not.toMatch(/<template|<!--\$[?!]-->/);
  }
});

test("lets nothing but one sheet and one short script stand before the first picture", () => {
  for (const file of pages) {
    const html = read(file);
    expect(html.match(/<link rel="stylesheet"[^>]*>/g), file).toHaveLength(1);
    const scripts = [...html.matchAll(/<script([^>]*)>([^<]*)/g)];
    const blocking = scripts.filter(
      ([, how = ""]) => !/type="(module|application\/json)"/.test(how),
    );
    expect(
      blocking.map(([, how, what]) => [how, (what?.length ?? 0) < 2500]),
      file,
    ).toEqual([["", true]]);
    // The policy would refuse it, and the page would look wrong until its script has come.
    expect(html, file).not.toMatch(/<[^>]* style="/);
  }
});

test("has few files, and none that is too large or hardly worth asking for", () => {
  const small = new Set<string>();
  for (const file of pages) {
    const names = [...read(file).matchAll(/"\/(assets\/[^"]+\.js)"/g)].map(([, name = ""]) => name);
    const few = [...new Set(names)].filter((name) => packed(name) < 4000);
    // Itself: what this page has and no other, or the short script of a screen in a page.
    expect(few.length, `small scripts of ${file}: ${few.join(" ")}`).toBeLessThan(4);
    for (const name of few) small.add(name);
  }
  for (const name of globSync("assets/*.js", { cwd: dist })) {
    expect(packed(name), name).toBeLessThan(100_000);
  }
});

const ways = ["/", "/pages/console/overview", "/components/button"].flatMap((path) =>
  Object.entries({ window: {}, phone, dark: { colorScheme: "dark" as const } }).map(
    ([name, device]) => [path, name, device] as const,
  ),
);
test.concurrent.each(ways)("shows %s without any script as it is with them: %s", async (...way) => {
  const [path, , device] = way;
  const look = (page: Page) =>
    page.evaluate(async () => {
      // When everything has come to its place, and the words are in their own letters: the browser
      // may say that a page has loaded before it has drawn it with them.
      await document.fonts.ready;
      const moving = document.getAnimations().filter(({ effect }) => {
        return Number.isFinite(effect?.getComputedTiming().endTime);
      });
      await Promise.allSettled(moving.map(({ finished }) => finished));
      const { fontFamily, color, backgroundColor } = getComputedStyle(document.body);
      const { width, height, x, y } = document.querySelector("h1")?.getBoundingClientRect() ?? {};
      return { fontFamily, color, backgroundColor, width, height, x, y };
    });
  let still: unknown;
  await open(
    path,
    async ({ page }) => {
      await page.waitForLoadState("load");
      still = await look(page);
    },
    { ...device, javaScriptEnabled: false },
  );
  await open(
    path,
    async ({ page }) => {
      await quiet(page);
      expect(await look(page)).toEqual(still);
    },
    device,
  );
});

/** Remembers the elements of the HTML, to find out later whether they are still those of the page. */
const watch = () => {
  addEventListener("DOMContentLoaded", () => {
    Object.assign(window, { first: [...document.querySelectorAll("#root *")] });
  });
};

test.concurrent.each([
  ["/", {}],
  ["/styles", {}],
  ["/pages/console/overview", {}],
  ["/pages/console/machines", {}],
  ["/components/table", {}],
  ["/components/time", {}],
  ["/start", {}],
  ["/foundations/languages", {}],
  ["/patterns/empty", { locale: "zh-CN" }],
  ["/spec/tokens", {}],
  ["/changes", {}],
  ["/", { locale: "zh-CN" }],
  ["/pages/console/overview", { ...phone, locale: "zh-CN", timezoneId: "Asia/Tokyo" }],
  [`/?style=${other.name}&mode=dark&density=compact&direction=rtl`, {}],
])("goes on with the HTML of %s for %j, and does not make it anew", async (path, device) => {
  await open(
    "/build.json",
    async ({ page, problems }) => {
      await page.addInitScript(watch);
      await page.goto(new URL(path, page.url()).href);
      await quiet(page);
      const [all, kept, parts] = await page.evaluate(() => {
        const { first } = window as unknown as { first: Element[] };
        const isKept = ({ isConnected }: Element) => isConnected;
        const large = first.filter((element) => element.matches("#root > *, main, h1"));
        return [first.length, first.filter(isKept).length, large.every(isKept)] as const;
      });
      expect(all).toBeGreaterThan(20);
      expect(parts, "the large parts of the page are the same").toBe(true);
      // What depends on the device is another: the rows of a long table, the icons of a style.
      expect(kept / all).toBeGreaterThan(0.75);
      // The status of a page that does not exist is a complaint of the browser as well.
      expect(problems.filter((problem) => !problem.includes("404"))).toEqual([]);
    },
    device,
  );
});

test("does what was pressed before the application had come", async () => {
  await open("/build.json", async ({ page, problems }) => {
    let go = () => {};
    const gone = new Promise<void>((resolve) => {
      go = resolve;
    });
    await page.route(/\.js$/, async (route) => {
      await gone;
      await route.continue();
    });
    const { origin } = new URL(page.url());
    void page.goto(`${origin}/pages/console/overview`);
    await page.getByRole("link", { name: "Machines", exact: true }).first().click();
    go();
    await page.getByRole("heading", { name: "Machines", level: 1 }).waitFor();
    expect(new URL(page.url()).pathname).toBe("/pages/console/machines");
    expect(problems).toEqual([]);
  });
});

// In a narrower window the frame is so narrow that its table becomes a list, which needs the script.
test("starts no second application for a screen that stands in a page", async () => {
  const wide = { viewport: { width: 1440, height: 900 } };
  const look = async ({ page, problems }: Opened) => {
    await page.locator("iframe").first().scrollIntoViewIfNeeded();
    const screen = page.frameLocator("iframe").first();
    await screen.getByRole("heading", { name: "Machines", level: 1 }).waitFor();
    await quiet(page);
    const scripts = () =>
      screen
        .locator("html")
        .evaluate(
          () =>
            performance.getEntriesByType("resource").filter(({ name }) => name.endsWith(".js"))
              .length,
        );
    expect(await scripts()).toBe(1);
    // It is there when somebody wants something of it.
    const rows = screen.locator('[data-livery="table.row"]');
    const all = await rows.count();
    await screen.getByRole("heading", { name: "Machines", level: 1 }).hover();
    await expect.poll(scripts).toBeGreaterThan(1);
    await screen.getByRole("searchbox").first().fill("primary");
    await expect.poll(() => rows.count()).toBeLessThan(all);
    expect(problems).toEqual([]);
  };
  await open("/motion", look, wide);
});

test("gives a file the same name as long as nothing has changed in it", () => {
  // The number of the build stands in the pages, so that a deployment changes no script for it.
  const { sha } = JSON.parse(read("build.json")) as { sha: string };
  const files = globSync("assets/*.js", { cwd: dist }).filter((file) => read(file).includes(sha));
  expect(files.map((file) => basename(file))).toEqual([]);
});
