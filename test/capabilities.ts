import type { Locator, Page } from "playwright";
import type { ExpectStatic } from "vitest";
import {
  type Experiment,
  type ExperimentState,
  experiments,
} from "../example/src/data/experiments.ts";
import { cargoOf, flights } from "../example/src/data/flights.ts";
import { toHandleOf } from "../example/src/data/overview.ts";
import { people } from "../example/src/data/people.ts";
import { orders, parties, stock, stockStateOf } from "../example/src/data/supplies.ts";
import { format } from "../example/src/format.ts";
import { areas, pages } from "../example/src/routes.ts";
import { text, texts } from "../example/src/text.ts";
import { settled } from "../preview/scripts/serve.ts";
import type { Driver } from "./driver.ts";

/**
 * One check for each line of spec/capabilities.md. It does the thing in the example application of a style
 * and looks at the result, which is the same for all styles.
 */

/** One open application, and the ways to use it that are the same in every style. */
export interface Desk {
  page: Page;
  driver: Driver;
  /** Loads an address of the application, and waits until it stands still. */
  at: (address: string) => Promise<void>;
  /** Loads an address without a title, such as that of one component. */
  go: (address: string) => Promise<void>;
  /** The address that is shown. */
  address: () => string;
  /** Another window, such as that of a colleague. */
  colleague: (address: string) => Promise<Desk>;
}

const words = text.experiments;
const all = experiments.map((one) => one.name);
const namesIn = (state: ExperimentState) =>
  experiments.filter((one) => one.state === state).map((one) => one.name);
const sorted = (names: readonly string[]) =>
  [...names].sort((one, other) => one.localeCompare(other));

const title = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true }).waitFor();
const button = (within: Page | Locator, name: string | RegExp) =>
  within.getByRole("button", { name, exact: true });
const names = async (desk: Desk) => (await desk.driver.runs(desk.page)).flat();
/** What can be read, with one space between two words. */
const wordsOf = async (within: Locator) => (await within.innerText()).replace(/\s+/g, " ");
/** A number that stands with a word, whichever of the two is first. An amount can stand between them. */
const counted = (label: string, count: number | string) =>
  new RegExp(
    `${label}\\s*([\\d,.]+ [a-z]+\\s*)?${count}(?![\\d,.])|(?<![\\d,.])${count}\\s*${label}`,
  );
const main = (page: Page) => page.locator("main").first();
const undo = (page: Page) => button(page, text.undo).last().click();
/** What a screen reader says when the element with the focus is reached. */
const focused = (page: Page) =>
  page.evaluate(() => {
    const one = document.activeElement as HTMLElement | null;
    if (!one || one === document.body) return "";
    const named = (one.getAttribute("aria-labelledby") ?? "")
      .split(" ")
      .map((id) => (id ? (document.getElementById(id)?.textContent ?? "") : ""))
      .join(" ");
    const label = (one as HTMLInputElement).labels?.[0]?.textContent ?? "";
    return (one.getAttribute("aria-label") || named.trim() || label || one.textContent || "")
      .replace(/\s+/g, " ")
      .trim();
  });
/** Goes on with Tab until the focus is where it was looked for. */
async function tabTo(page: Page, name: RegExp, kind = "*") {
  const passed: string[] = [];
  for (let step = 0; step < 60; step += 1) {
    const now = await focused(page);
    const fits = await page.evaluate((one) => document.activeElement?.matches(one), kind);
    if (fits && name.test(now)) return;
    passed.push(now);
    await page.keyboard.press("Tab");
  }
  throw new Error(`The keyboard does not come to ${name}. It came to: ${passed.join(" | ")}`);
}
async function choose(page: Page, field: RegExp, option: string) {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}
/** Fills in the form of an experiment and sends it. */
async function addExperiment(desk: Desk, name: string) {
  const { page } = desk;
  await desk.at("/experiments/new");
  await page.getByRole("textbox", { name: text.form.name }).fill(name);
  await page.getByRole("textbox", { name: text.form.code }).fill("OCE-09");
  await page.getByRole("combobox", { name: text.form.lead }).click();
  await page.getByRole("option", { name: /Chloe Marchetti/ }).click();
  await button(page, text.form.submit).click();
  await title(page, name);
}
/** From the open record to the list it belongs to. */
const backTo = async (desk: Desk, list: string) => {
  await desk.page
    .getByRole("link", { name: list, exact: true })
    .locator("visible=true")
    .last()
    .click();
  await title(desk.page, list);
};
const pick = async (desk: Desk, typed: string, option: string | RegExp) => {
  await desk.page.keyboard.type(typed);
  await desk.page.getByRole("option", { name: option }).first().click();
};

/** Through the navigation, as far as it needs: first the function, then the page. */
async function reach(desk: Desk, key: string) {
  const page = pages.find((one) => one.key === key) as (typeof pages)[number];
  const area = areas.find((one) => one.pages.includes(page));
  const link = (label: string) =>
    desk.page
      .getByRole("navigation")
      .getByRole("link", { name: new RegExp(`^${label}(\\s*\\d+)?$`) })
      .locator("visible=true")
      .first();
  if (!(await link(page.label).isVisible())) await link(area?.label ?? "").click();
  if (desk.address().split("?")[0] !== page.path) await link(page.label).click();
}

const foundBy = (one: Experiment) =>
  [one.name, one.code, one.place, people.find((other) => other.id === one.lead)?.name]
    .join(" ")
    .toLowerCase();

/** The checks, by the name of the capability. Several run at once, so each has the `expect` of its test. */
export const checksWith = (expect: ExpectStatic): Record<string, (desk: Desk) => Promise<void>> => {
  /** Waits until the list has these records, in any order. */
  const lists = (desk: Desk, expected: readonly string[]) =>
    expect.poll(async () => sorted(await names(desk))).toEqual(sorted(expected));
  const reads = (within: Locator, expected: string | RegExp) =>
    expect
      .poll(() => wordsOf(within))
      [typeof expected === "string" ? "toContain" : "toMatch"](expected as never);
  /** Opens the search over everything, which every page has. */
  const openPalette = async (desk: Desk) => {
    await desk.page
      .getByRole("button", { name: new RegExp(`^${text.search}`) })
      .first()
      .click();
    await expect
      .poll(() => desk.page.evaluate(() => document.activeElement?.getAttribute("role")))
      .toBe("combobox");
  };
  return {
    "frame.reach": async (desk) => {
      await desk.at("/experiments");
      for (const one of [...pages, ...[...pages].reverse()]) {
        await reach(desk, one.key);
        await title(desk.page, one.label);
        expect(desk.address()).toBe(one.path);
      }
    },
    "frame.find": async (desk) => {
      await desk.at("/stock");
      await openPalette(desk);
      await pick(desk, "tide", /Tide gauge/);
      await title(desk.page, "Tide gauge");
      await openPalette(desk);
      await pick(desk, "field par", new RegExp(text.parties.title));
      await title(desk.page, text.parties.title);
    },
    "frame.commands": async (desk) => {
      await desk.at("/weather");
      await openPalette(desk);
      await pick(desk, "plan fl", text.flights.add);
      await title(desk.page, text.flights.title).catch(() => undefined);
      await button(desk.page, text.flights.add).last().waitFor();
      expect(desk.address()).toBe("/flights/new");
    },
    "frame.waiting": async (desk) => {
      const { page } = desk;
      const science = page
        .getByRole("navigation")
        .getByRole("link", { name: /^(Science|Experiments)/ });
      const waiting = async () => /\d+/.exec((await science.allInnerTexts()).join(" "))?.[0] ?? "0";
      await desk.at("/experiments");
      // One experiment has stopped. When somebody pauses it, nothing waits any more.
      expect(await waiting()).toBe("1");
      await page.getByRole("checkbox", { name: "Seismometer array" }).click();
      await button(page.getByRole("toolbar"), words.pause).click();
      await expect.poll(waiting).toBe("0");
      await undo(page);
      await expect.poll(waiting).toBe("1");
    },
    "frame.mode": async (desk) => {
      const { page } = desk;
      await page.emulateMedia({ colorScheme: "dark" });
      await desk.at("/");
      /** The colour behind the title of the page. */
      const ground = () =>
        page.evaluate(() => {
          for (
            let one = document.querySelector("h1") as Element | null;
            one;
            one = one.parentElement
          ) {
            const { backgroundColor } = getComputedStyle(one);
            if (!/^rgba\(.*, 0\)$/.test(backgroundColor)) return backgroundColor;
          }
          return "";
        });
      const dark = await ground();
      const account = () => button(page, new RegExp(text.account.name)).first().click();
      await account();
      await page.getByRole("radio", { name: text.account.light }).click();
      await expect.poll(ground).not.toBe(dark);
      const light = await ground();
      await page.reload();
      await settled(page);
      expect(await ground()).toBe(light);
      await account();
      await page.getByRole("radio", { name: text.account.system }).click();
      await expect.poll(ground).toBe(dark);
    },
    "frame.account": async ({ page, at }) => {
      await at("/orders");
      await button(page, new RegExp(text.account.name)).first().click();
      const panel = page.getByRole("dialog");
      await reads(panel, text.account.name);
      await reads(panel, text.account.role);
      await panel.getByText(text.account.signOut).click();
      await title(page, text.signIn.title);
    },
    "frame.focus": async ({ page, at }) => {
      await at("/experiments");
      for (let step = 1; step <= 30; step += 1) {
        await page.keyboard.press("Tab");
        const place = await page.evaluate(() => {
          const one = document.activeElement;
          if (!one || one === document.body) return null;
          const { x, y, width, height } = one.getBoundingClientRect();
          return { x, y, width, height, name: one.textContent || one.getAttribute("aria-label") };
        });
        expect(place, `the place of the focus after ${step} steps`).not.toBeNull();
        if (!place) return;
        const left = Math.max(0, place.x - 6);
        const top = Math.max(0, place.y - 6);
        const clip = {
          x: left,
          y: top,
          width: Math.min(1440, place.x + place.width + 6) - left,
          height: Math.min(900, place.y + place.height + 6) - top,
        };
        expect(clip.width > 0 && clip.height > 0, `${place.name} is in the window`).toBe(true);
        const shown = await page.screenshot({ clip });
        // The next step still goes on from here when the focus is taken away.
        await page.evaluate(() => (document.activeElement as HTMLElement).blur());
        expect(shown.equals(await page.screenshot({ clip })), `the focus on ${place.name}`).toBe(
          false,
        );
      }
    },
    "frame.skip": async ({ page, at }) => {
      await at("/experiments");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!document.activeElement?.closest("main"))).toBe(true);
      expect(
        await page.evaluate(() => !!document.activeElement?.closest("main")?.querySelector("h1")),
      ).toBe(true);
    },
    "frame.lost": async (desk) => {
      await desk.at("/no-such-page");
      await title(desk.page, text.missing.title);
      await desk.page.getByText(text.missing.action, { exact: true }).click();
      await title(desk.page, text.overview.title);
    },

    "overview.waiting": async (desk) => {
      const { page } = desk;
      await desk.at("/");
      const waiting = toHandleOf({ experiments, flights, stock, parties });
      await reads(main(page), counted(text.overview.handle, waiting.length));
      const [first] = waiting;
      if (!first) throw new Error("Nothing waits in the example.");
      // The place in which each stands on the page, as somebody reads it.
      const places = await page.evaluate(
        (list) =>
          list.map((name) => {
            const walker = document.createTreeWalker(
              document.querySelector("main") as Element,
              NodeFilter.SHOW_TEXT,
            );
            for (let node = walker.nextNode(); node; node = walker.nextNode())
              if (node.textContent?.trim() === name && node.parentElement?.checkVisibility()) {
                const range = document.createRange();
                range.selectNodeContents(node);
                return range.getBoundingClientRect().top + window.scrollY;
              }
            return -1;
          }),
        waiting.map((one) => one.name),
      );
      expect(
        places.every((place) => place >= 0),
        `all of them are there: ${places}`,
      ).toBe(true);
      expect(places[0]).toBe(Math.min(...places));
      await main(page).getByRole("link", { name: first.name }).first().click();
      await title(page, first.name);
    },
    "overview.act": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/");
      const waiting = toHandleOf({ experiments, flights, stock, parties });
      const count = () => wordsOf(main(page));
      expect(await count()).toMatch(counted(text.overview.handle, waiting.length));
      const item = waiting.find((one) => one.kind === "stock");
      await driver.answer?.(page, item?.name ?? "", text.stock.order);
      await expect.poll(count).toMatch(counted(text.overview.handle, waiting.length - 1));
      await undo(page);
      await expect.poll(count).toMatch(counted(text.overview.handle, waiting.length));
      expect(desk.address()).toBe("/");
    },
    "overview.figures": async ({ page, at }) => {
      await at("/");
      for (const label of Object.values(text.overview.figures)) await reads(main(page), label);
      const before = await wordsOf(main(page));
      await page.getByRole("radio", { name: text.ranges["7d"] }).click();
      await expect.poll(() => wordsOf(main(page))).not.toBe(before);
      expect(await page.getByRole("radio", { name: text.ranges["7d"] }).isChecked()).toBe(true);
    },

    "list.open": async (desk) => {
      await desk.at("/experiments");
      const row = desk.driver.row(desk.page, "Ozone column");
      const box = await row.boundingBox();
      // Beside the name, where nothing else is.
      await row.click({ position: { x: (box?.width ?? 0) / 2, y: (box?.height ?? 0) - 6 } });
      await title(desk.page, "Ozone column");
    },
    "list.search": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments");
      const search = page.getByRole("searchbox");
      await search.fill("weather");
      await lists(desk, ["Plateau weather station", "Weather balloon", "Station weather"]);
      await search.fill("whale");
      await page.getByText(words.noMatch).waitFor();
      expect(await names(desk)).toEqual([]);
      await button(page, text.clear).first().click();
      await lists(desk, all);
    },
    "list.states": async (desk) => {
      await desk.at("/experiments");
      for (const [state, label] of Object.entries(words.states))
        await reads(main(desk.page), counted(label, namesIn(state as ExperimentState).length));
      await desk.at("/orders");
      await reads(main(desk.page), counted(text.orders.states.customs, 0));
    },
    "list.state": async (desk) => {
      await desk.at("/experiments");
      const paused = button(desk.page, new RegExp(`^${words.states.paused}`));
      await paused.click();
      await lists(desk, namesIn("paused"));
      await button(desk.page, new RegExp(`^${words.states.gaps}`)).click();
      await lists(desk, namesIn("gaps"));
      await button(desk.page, new RegExp(`^${words.states.gaps}`)).click();
      await lists(desk, all);
    },
    "list.many-states": async (desk) => {
      const { page } = desk;
      await desk.at("/orders");
      const states = Object.entries(text.orders.states);
      expect(states).toHaveLength(8);
      for (const [state, label] of states) {
        const own = orders.filter((one) => one.state === state).map((one) => one.what);
        await reads(main(page), counted(label, own.length));
        if (own.length === 0) continue;
        const press = button(page, new RegExp(`^${label}`));
        await press.click();
        await lists(desk, own);
        await press.click();
        await lists(
          desk,
          orders.map((one) => one.what),
        );
      }
      const over = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(over).toBeLessThanOrEqual(0);
    },
    "list.sums": async (desk) => {
      await desk.at("/orders");
      const sums = Object.keys(text.orders.states)
        .map((state) =>
          orders.filter((one) => one.state === state).reduce((sum, one) => sum + one.weight, 0),
        )
        .filter(Boolean)
        .map((sum) => `${format.number(sum)} kg`);
      const shown = () => wordsOf(main(desk.page));
      for (const sum of sums) expect(await shown()).toContain(sum);
      await button(desk.page, text.orders.columns.order).click();
      for (const sum of sums) expect(await shown()).toContain(sum);
    },
    "list.filter": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/experiments");
      const before = await wordsOf(driver.narrowed(page));
      await driver.openFilters(page);
      await choose(page, new RegExp(words.field), words.fields.glaciology);
      await lists(
        desk,
        experiments.filter((one) => one.field === "glaciology").map((one) => one.name),
      );
      await page.keyboard.press("Escape");
      await driver.narrowed(page).waitFor();
      expect(await wordsOf(driver.narrowed(page))).not.toBe(before);
    },
    "list.sort": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/experiments");
      const head = button(page, words.columns.name).first();
      await head.click();
      await expect
        .poll(async () => (await driver.runs(page)).every((run) => `${run}` === `${sorted(run)}`))
        .toBe(true);
      const up = await driver.runs(page);
      await head.click();
      await expect.poll(() => driver.runs(page)).toEqual(up.map((run) => [...run].reverse()));
      await lists(desk, all);
    },
    "list.sort-all": async (desk) => {
      await desk.at("/experiments");
      await button(desk.page, words.columns.name).first().click();
      await expect.poll(() => names(desk)).toEqual(sorted(all));
    },
    "list.tick": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments");
      const bar = page.getByRole("toolbar");
      const tick = (name: string | RegExp) => page.getByRole("checkbox", { name, exact: true });
      await tick("Ozone column").click();
      await reads(bar, /\b1\b/);
      await tick("Aerosol sampler").click();
      await reads(bar, /\b2\b/);
      await tick("Ozone column").click();
      await reads(bar, /\b1\b/);
      await tick(/^All( experiments)?$/).click();
      await reads(bar, /\b18\b/);
      await tick(/^All( experiments)?$/).click();
      await bar.waitFor({ state: "hidden" });
    },
    "list.act": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments");
      for (const name of ["Ozone column", "Aerosol sampler"])
        await page.getByRole("checkbox", { name }).click();
      await button(page.getByRole("toolbar"), words.pause).click();
      await reads(main(page), counted(words.states.paused, 4));
      await undo(page);
      await reads(main(page), counted(words.states.paused, 2));
    },
    "list.row-act": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/stock");
      const item = stock.find((one) => stockStateOf(one) === "low" && !one.ordered);
      const name = item?.name ?? "";
      await driver.actOnRow(page, name, text.stock.order);
      await page.getByText(text.stock.ordered).first().waitFor();
      expect(desk.address()).toBe("/stock");
      // The order is there, and it is gone when the action is taken back.
      const before = orders.map((one) => one.what);
      await reach(desk, "orders");
      await expect.poll(async () => (await names(desk)).length).toBe(before.length + 1);
      await undo(page);
      await lists(desk, before);
    },
    "list.kind": async (desk) => {
      await desk.at("/experiments");
      const signs = new Map<string, string[]>();
      for (const { name, field } of experiments) {
        const word = words.fields[field];
        // The smallest part of the row that holds a sign and says the word of the kind.
        const sign = await desk.driver.row(desk.page, name).evaluate(
          (row, kind) =>
            [...row.querySelectorAll("*")]
              .filter((one) =>
                (one.getAttribute("aria-label") ?? one.textContent ?? "").includes(kind),
              )
              .findLast((one) => one.querySelector("svg"))
              ?.querySelector("svg")?.innerHTML ?? "",
          word,
        );
        expect(sign, `the sign and the word for the kind of ${name}`).not.toBe("");
        signs.set(word, [...(signs.get(word) ?? []), sign]);
      }
      // One sign for each kind, and another one for every other kind.
      const own = [...signs.values()].map((all) => new Set(all));
      expect(own.every((one) => one.size === 1)).toBe(true);
      expect(new Set(own.flatMap((one) => [...one])).size).toBe(own.length);
    },
    "list.long-name": async (desk) => {
      const long = "Salinity and temperature of the water under the ice at 40 metres";
      await addExperiment(desk, long);
      await backTo(desk, words.title);
      const cut = await desk.driver.row(desk.page, long).evaluate((row, name) => {
        const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (node.textContent?.trim() !== name) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const written = range.getBoundingClientRect();
          // Everything around the name leaves room for all of it.
          for (
            let box = node.parentElement;
            box && box !== document.body;
            box = box.parentElement
          ) {
            const { overflowX } = getComputedStyle(box);
            const { left, right, width } = box.getBoundingClientRect();
            if (
              width &&
              overflowX !== "visible" &&
              (written.right > right + 1 || written.left < left - 1)
            )
              return `cut by ${box.className}`;
          }
          return written.right <= window.innerWidth ? "" : "outside of the window";
        }
        return "not there";
      }, long);
      expect(cut).toBe("");
    },
    "list.keys": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments");
      const order = await names(desk);
      await tabTo(page, new RegExp(`^${order[0]}`), "a");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      expect(await focused(page)).toContain(order[2]);
      await page.keyboard.press("ArrowUp");
      expect(await focused(page)).toContain(order[1]);
      await page.keyboard.press("Enter");
      await title(page, order[1] ?? "");
    },
    "list.address": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/experiments");
      await page.getByRole("searchbox").fill("a");
      await driver.openFilters(page);
      await choose(page, new RegExp(words.field), words.fields.glaciology);
      await page.keyboard.press("Escape");
      await button(page, new RegExp(`^${words.states.recording}`)).click();
      await button(page, words.columns.name).first().click();
      await button(page, words.columns.name).first().click();
      const found = experiments
        .filter(
          (one) =>
            one.state === "recording" && one.field === "glaciology" && foundBy(one).includes("a"),
        )
        .map((one) => one.name);
      await lists(desk, found);
      const mine = await driver.runs(page);
      const other = await desk.colleague(desk.address());
      await expect.poll(() => driver.runs(other.page)).toEqual(mine);
      expect(await other.page.getByRole("searchbox").inputValue()).toBe("a");
      expect(await wordsOf(driver.narrowed(other.page))).toBe(await wordsOf(driver.narrowed(page)));
    },
    "list.back": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/experiments");
      await page.getByRole("searchbox").fill("weather");
      await button(page, words.columns.name).first().click();
      await expect.poll(async () => (await names(desk)).length).toBe(3);
      const before = await driver.runs(page);
      for (const back of [() => backTo(desk, words.title), () => page.goBack()]) {
        await page.getByRole("link", { name: "Station weather" }).first().click();
        await title(page, "Station weather");
        await back();
        await title(page, words.title);
        expect(await page.getByRole("searchbox").inputValue()).toBe("weather");
        expect(await driver.runs(page)).toEqual(before);
      }
    },
    // The list of the example is short, so the component is used where all components are shown.
    "list.pages": async ({ page, go }) => {
      await go("/parts/pagination");
      await page
        .getByText(/^1–50 of/)
        .first()
        .waitFor();
      const next = button(page, text.frame.next);
      const previous = button(page, text.frame.previous);
      expect(await previous.isDisabled()).toBe(true);
      await page
        .getByText(/^1–50 of/)
        .first()
        .waitFor();
      await next.click();
      await page
        .getByText(/^51–100 of/)
        .first()
        .waitFor();
      await previous.click();
      await page
        .getByText(/^1–50 of/)
        .first()
        .waitFor();
    },
    "list.loading": async (desk) => {
      await desk.at("/experiments?show=loading");
      await desk.page.getByRole("status", { name: words.title }).waitFor();
      expect(await names(desk)).toEqual([]);
      await title(desk.page, words.title);
    },
    "list.failed": async (desk) => {
      await desk.at("/experiments?show=failed");
      await reads(main(desk.page), words.failed);
      await reads(main(desk.page), words.failedWhat);
      await button(desk.page, text.retry).click();
      await lists(desk, all);
    },
    "list.empty": async (desk) => {
      const { page } = desk;
      await desk.at("/samples");
      await reads(main(page), text.samples.empty);
      await page
        .getByRole("link", { name: text.samples.add })
        .or(button(page, text.samples.add))
        .first()
        .click();
      await page.getByRole("textbox", { name: text.forms.label }).fill("FS-26-001");
      const number = page.getByRole("textbox", { name: /Weight/ });
      if (await number.isVisible()) await number.fill("4");
      await button(page, text.samples.add).last().click();
      await reads(main(page), "FS-26-001");
      await expect
        .poll(async () => (await wordsOf(main(page))).includes(text.samples.empty))
        .toBe(false);
    },
    "list.group": async (desk) => {
      await desk.at("/experiments");
      const runs = await desk.driver.runs(desk.page);
      const states = Object.keys(words.states) as ExperimentState[];
      const written = (groups: string[][]) => sorted(groups.map((names) => `${sorted(names)}`));
      expect(written(runs)).toEqual(written(states.map(namesIn)));
    },
    "list.beside": async (desk) => {
      await desk.at("/experiments");
      const before = await names(desk);
      await desk.page.getByRole("link", { name: "Ozone column" }).first().click();
      await title(desk.page, "Ozone column");
      expect(await names(desk)).toEqual(before);
      for (const name of ["Seismometer array", "Aerosol sampler"])
        expect(await desk.page.getByRole("link", { name }).first().isVisible()).toBe(true);
      await desk.page.getByRole("link", { name: "Aerosol sampler" }).first().click();
      await title(desk.page, "Aerosol sampler");
    },
    "list.unfold": async (desk) => {
      const { page, driver } = desk;
      await desk.at("/team");
      const [person] = people;
      const row = driver.row(page, person?.name ?? "");
      await row.waitFor();
      const before = await wordsOf(main(page));
      expect(before).not.toContain(text.team.facts.room);
      await driver.unfold?.(page, person?.name ?? "");
      await reads(main(page), text.team.facts.room);
      expect((await names(desk)).length).toBe(people.length);
      await driver.unfold?.(page, person?.name ?? "");
      await expect.poll(() => wordsOf(main(page))).not.toContain(text.team.facts.room);
    },

    "object.state": async (desk) => {
      await desk.at("/experiments/seismometer-array");
      const one = experiments.find((other) => other.id === "seismometer-array");
      await reads(desk.driver.record(desk.page), words.states.stopped);
      await reads(desk.driver.record(desk.page), one?.reason ?? "");
    },
    "object.next": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments?q=weather");
      const order = await names(desk);
      await page.getByRole("link", { name: order[0] }).first().click();
      await title(page, order[0] ?? "");
      const turn = (label: string) =>
        page
          .getByRole("link", { name: new RegExp(`^${label}`) })
          .or(page.getByRole("button", { name: new RegExp(`^${label}`) }))
          .locator("visible=true")
          .first();
      await turn(text.frame.next).click();
      await title(page, order[1] ?? "");
      await turn(text.frame.next).click();
      await title(page, order[2] ?? "");
      await turn(text.frame.previous).click();
      await title(page, order[1] ?? "");
    },
    "object.act": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/ozone-column");
      await button(page, words.pause).click();
      await reads(desk.driver.record(page), words.states.paused);
      await button(page, words.resume).waitFor();
      await undo(page);
      await button(page, words.pause).waitFor();
      await reads(desk.driver.record(page), words.states.recording);
    },
    "object.edit": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/ozone-column");
      await page.getByRole("link", { name: words.edit, exact: true }).click();
      const name = page.getByRole("textbox", { name: text.form.name });
      await expect.poll(() => name.inputValue()).toBe("Ozone column");
      await name.fill("Ozone above the station");
      await button(page, text.save).click();
      await title(page, "Ozone above the station");
      await backTo(desk, words.title);
      expect(await names(desk)).toContain("Ozone above the station");
    },
    "object.remove": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/ozone-column");
      const ask = async () => {
        await button(page, text.more).locator("visible=true").last().click();
        await page.getByRole("menuitem", { name: words.remove }).click();
        await reads(page.getByRole("alertdialog"), words.removeWhat);
      };
      await ask();
      await button(page.getByRole("alertdialog"), text.cancel).click();
      await page.getByRole("alertdialog").waitFor({ state: "hidden" });
      await title(page, "Ozone column");
      await ask();
      await button(page.getByRole("alertdialog"), words.remove).click();
      await title(page, words.title);
      await lists(
        desk,
        all.filter((name) => name !== "Ozone column"),
      );
      await undo(page);
      await title(page, "Ozone column");
    },
    "object.parts": async (desk) => {
      const { page } = desk;
      await desk.at("/flights/FS-216");
      const flight = flights.find((one) => one.id === "FS-216");
      const record = desk.driver.record(page);
      const [first] = flight?.people ?? [];
      const person = people.find((one) => one.id === first);
      await record
        .getByRole("link", { name: new RegExp(person?.name ?? "") })
        .first()
        .click();
      await expect.poll(() => desk.address()).toBe(`/team/${person?.id}`);
      await reads(main(page), person?.name ?? "");
      await reads(main(page), text.team.facts.room);
    },
    "object.parts-sort": async (desk) => {
      const { page } = desk;
      await desk.at("/flights/FS-216");
      const record = desk.driver.record(page);
      await record.getByRole("tab", { name: new RegExp(`^${text.flights.tabs.cargo}`) }).click();
      const weights = async () =>
        (await record.getByRole("tabpanel").getByRole("row").allInnerTexts())
          .map((row) => /([\d,]+) kg/.exec(row)?.[1]?.replace(",", ""))
          .filter(Boolean)
          .map(Number);
      const flight = flights.find((one) => one.id === "FS-216");
      const count = flight ? cargoOf(flight).length : 0;
      const head = record.getByRole("columnheader", { name: text.flights.cargoColumns.weight });
      // The first press can take back the order in which the table comes.
      const put = async (way: string) => {
        for (let press = 0; press < 3 && (await head.getAttribute("aria-sort")) !== way; press += 1)
          await head.getByRole("button").click();
        expect(await head.getAttribute("aria-sort")).toBe(way);
        return (await weights()).slice(0, count);
      };
      const up = await put("ascending");
      expect(up).toHaveLength(count);
      expect(up).toEqual([...up].sort((one, other) => one - other));
      expect(await put("descending")).toEqual([...up].reverse());
    },
    "object.chart": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments?q=firn");
      await tabTo(page, /^Firn temperature/, "a");
      await page.keyboard.press("Enter");
      await title(page, "Firn temperature");
      const chart = () =>
        page.evaluate(() => {
          const one = document.activeElement;
          return one?.matches("[role=slider], input[type=range]")
            ? one.getAttribute("aria-valuetext")
            : null;
        });
      // Past what comes before it, to the chart with an axis.
      for (let step = 0; step < 60; step += 1) {
        if ((await chart()) !== null && (await focused(page)).includes(text.ranges["24h"])) break;
        await page.keyboard.press("Tab");
      }
      expect(await focused(page)).toContain(text.ranges["24h"]);
      await page.keyboard.press("Home");
      const first = await chart();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      const third = await chart();
      expect(first).toMatch(/\d/);
      expect(third).toMatch(/\d/);
      expect(third).not.toBe(first);
      await page.keyboard.press("End");
      expect(await chart()).not.toBe(third);
    },
    "object.course": async (desk) => {
      const { page } = desk;
      await desk.at("/orders/PO-1187");
      const course = desk.driver.record(page).getByRole("list", { name: text.orders.course });
      const steps = Object.values(text.orders.states).slice(0, 7);
      for (const label of steps) await reads(course, label);
      const here = course.locator('[aria-current="step"]');
      await reads(here, text.orders.states.arriving);
      await button(page, text.orders.next.arriving).click();
      await reads(here, text.orders.states.received);
      await undo(page);
      await reads(here, text.orders.states.arriving);
    },
    "object.history": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/seismometer-array");
      const record = desk.driver.record(page);
      await reads(record, words.history);
      const events = record.getByRole("listitem").filter({ has: page.locator("time") });
      const before = await events.count();
      expect(before).toBeGreaterThan(1);
      await button(page, words.pause).click();
      // What was just done stands first, with the time and the name of who did it.
      await expect.poll(() => events.count()).toBe(before + 1);
      await reads(events.first(), text.account.name);
      expect((await events.first().locator("time").innerText()).trim()).not.toBe("");
    },
    "object.copy": async (desk) => {
      const { page } = desk;
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await desk.at("/experiments/ozone-column");
      const { code } = experiments.find((one) => one.id === "ozone-column") as Experiment;
      await button(desk.driver.record(page), new RegExp(`${text.frame.copy}|${code}`))
        .first()
        .click();
      await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(code);
    },
    "object.missing": async (desk) => {
      await desk.at("/experiments/not-one-of-them");
      await reads(main(desk.page), text.missing.record);
      await desk.page.getByText(text.missing.back, { exact: true }).click();
      await title(desk.page, words.title);
      await lists(desk, all);
    },

    "form.add": async (desk) => {
      await addExperiment(desk, "Sea ice thickness");
      await backTo(desk, words.title);
      await lists(desk, [...all, "Sea ice thickness"]);
    },
    "form.keys": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/new");
      await tabTo(page, new RegExp(`^${text.form.name}`));
      await page.keyboard.type("Sea ice thickness");
      await tabTo(page, new RegExp(`^${text.form.code}`));
      await page.keyboard.type("OCE-09");
      await tabTo(page, new RegExp(`^${text.form.lead}`));
      await page.keyboard.type("march");
      await page.getByRole("option", { name: /Chloe Marchetti/ }).waitFor();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await tabTo(page, new RegExp(`^${text.form.submit}$`));
      await page.keyboard.press("Enter");
      await title(page, "Sea ice thickness");
    },
    "form.wrong": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/new");
      await button(page, text.form.submit).click();
      const name = page.getByRole("textbox", { name: text.form.name });
      await expect.poll(() => name.evaluate((one) => one === document.activeElement)).toBe(true);
      expect(await name.getAttribute("aria-invalid")).toBe("true");
      const said = (field: Locator) =>
        field.evaluate((one) =>
          (one.getAttribute("aria-describedby") ?? "")
            .split(" ")
            .map((id) => (id ? document.getElementById(id)?.textContent : ""))
            .join(" "),
        );
      expect(await said(name)).toContain(text.form.needName);
      await page.getByText(text.form.needName).waitFor();
      // An answer takes the words away.
      await name.fill("Sea ice");
      await page.getByText(text.form.needName).waitFor({ state: "hidden" });
    },
    "form.leave": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments");
      await page.getByRole("link", { name: text.form.submit }).first().click();
      const name = page.getByRole("textbox", { name: text.form.name });
      await name.fill("Sea ice");
      const leave = () => button(page, text.cancel).last().click();
      await leave();
      const question = page.getByRole("alertdialog");
      await reads(question, text.form.leaveTitle);
      await button(question, text.form.stay).click();
      await question.waitFor({ state: "hidden" });
      expect(await name.inputValue()).toBe("Sea ice");
      await leave();
      await button(question, text.form.leave).click();
      await title(page, words.title);
      await lists(desk, all);
    },
    "form.find": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/new");
      const lead = page.getByRole("combobox", { name: text.form.lead });
      await lead.click();
      expect(await page.getByRole("option").count()).toBeGreaterThan(3);
      await page.keyboard.type("march");
      await expect.poll(() => page.getByRole("option").count()).toBe(1);
      await page.getByRole("option", { name: /Chloe Marchetti/ }).click();
      await expect
        .poll(() => lead.evaluate((one) => (one as HTMLInputElement).value || one.textContent))
        .toContain("Chloe Marchetti");
    },
    "form.day": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/new");
      const starts = button(page, new RegExp(`^${text.form.starts}`));
      await starts.click();
      const day = page.getByRole("grid").getByRole("button", { name: /November 20th/ });
      await day.click();
      await expect.poll(() => wordsOf(starts)).toContain("20");
    },
    "form.files": async (desk) => {
      const { page } = desk;
      await desk.at("/experiments/new");
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        page.getByText(text.form.filesAction).click(),
      ]);
      await chooser.setFiles({
        name: "drift.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("1,2"),
      });
      await page.getByText("drift.csv").waitFor();
      await page.getByRole("button", { name: /drift\.csv/ }).click();
      await page.getByText("drift.csv").waitFor({ state: "hidden" });
    },

    "settings.save": async (desk) => {
      const { page } = desk;
      await desk.at("/settings");
      const save = button(page, text.save);
      const open = async () => (await save.isVisible()) && (await save.isEnabled());
      expect(await open()).toBe(false);
      const name = page.getByRole("textbox", { name: text.settings.station.name });
      await name.fill("Fulmar North");
      await expect.poll(open).toBe(true);
      await save.click();
      await page.getByText(text.saved).first().waitFor();
      await expect.poll(open).toBe(false);
      await reach(desk, "stock");
      await title(page, text.stock.title);
      await reach(desk, "station");
      await expect.poll(() => name.inputValue()).toBe("Fulmar North");
    },
    "settings.undo": async (desk) => {
      const { page } = desk;
      await desk.at("/settings");
      const name = page.getByRole("textbox", { name: text.settings.station.name });
      const before = await name.inputValue();
      await name.fill("Fulmar North");
      await button(page, text.undo).or(button(page, text.cancel)).first().click();
      await expect.poll(() => name.inputValue()).toBe(before);
    },
    "settings.language": async (desk) => {
      const { page } = desk;
      const { zh } = texts;
      await desk.at("/settings");
      await choose(page, new RegExp(text.settings.station.speaks), "中文");
      await button(page, text.save).click();
      await title(page, zh.settings.station.title);
      expect(await page.evaluate(() => document.documentElement.lang)).toBe("zh-CN");
      await page.reload();
      await title(page, zh.settings.station.title);
      await desk.at("/experiments");
      await title(page, zh.experiments.title);
      await button(page, zh.experiments.add)
        .or(page.getByRole("link", { name: zh.experiments.add }))
        .first()
        .waitFor();
      await reads(page.locator("table").first(), zh.experiments.columns.name);
    },

    "sign-in.wrong": async (desk) => {
      const { page } = desk;
      await desk.at("/sign-in");
      const send = button(page, text.signIn.submit);
      await send.click();
      await reads(page.locator("body"), text.signIn.needEmail);
      await page.getByRole("textbox", { name: text.signIn.email }).fill("ingrid@fulmar.example");
      await page.getByLabel(text.signIn.password, { exact: true }).fill("x");
      await send.click();
      await reads(page.locator("body"), text.signIn.wrong);
      expect(desk.address()).toBe("/sign-in");
      await page.getByLabel(text.signIn.password, { exact: true }).fill("long enough");
      await send.click();
      await title(page, text.overview.title);
    },
    "sign-in.enter": async (desk) => {
      const { page } = desk;
      await desk.at("/sign-in");
      await page.getByRole("textbox", { name: text.signIn.email }).fill("ingrid@fulmar.example");
      await page.getByLabel(text.signIn.password, { exact: true }).fill("long enough");
      await page.keyboard.press("Enter");
      await title(page, text.overview.title);
      expect(desk.address()).toBe("/");
    },

    "public.read": async (desk) => {
      const { page } = desk;
      await desk.at("/about");
      await title(page, text.public.title);
      await reads(page.locator("body"), text.public.lead);
      await page
        .getByRole("navigation")
        .getByRole("link", { name: text.public.parts.contact, exact: true })
        .first()
        .click();
      const contact = page.getByRole("heading", { name: text.public.contact, exact: true });
      await expect
        .poll(async () => {
          const box = await contact.boundingBox();
          return !!box && box.y >= 0 && box.y < 844;
        })
        .toBe(true);
      await page.getByRole("link", { name: text.public.signIn }).first().click();
      await title(page, text.signIn.title);
    },
  };
};
