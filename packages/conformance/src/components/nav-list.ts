import { navList } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { inEachLook } from "../looks.ts";
import { type Around, findParts, getPart, mount, settled, there } from "../mount.ts";
import { changedPixels, picture } from "../picture.ts";
import { slidesCheck } from "../shared/moves.ts";
import { defineSuite } from "../suite.ts";
import { poll } from "../wait.ts";

const items = [
  { id: "overview", label: "Overview", href: "#overview" },
  { id: "machines", label: "Machines", href: "#machines", group: "Infrastructure", count: 1200 },
  { id: "networks", label: "Networks", href: "#networks", group: "Infrastructure" },
  { id: "alerts", label: "Alerts", href: "#alerts", group: "Response" },
] as const;
const base = { label: "Product", items };
const labels = () => findParts(navList, "label").map(({ textContent }) => textContent);
const collapsible = { props: { collapsible: true, current: "machines" } };

const plain = { props: { items: [items[0]] } };

/** The bar of a shell in a wide window, where the list is a row. */
const inBar: Around = (element, { AppShell }) => {
  const children = "12 machines";
  return createElement(AppShell, { brand: "Beacon", areas: element, children });
};

/** Few and short enough for the bar in every font. */
const few = [
  { id: "home", label: "Home", href: "#home" },
  { id: "machines", label: "Machines", href: "#machines", group: "Infrastructure" },
  { id: "jobs", label: "Jobs", href: "#jobs", group: "Infrastructure" },
  { id: "logs", label: "Logs", href: "#logs", group: "Response" },
] as const;

/**
 * More than the bar has room for, in every font: what is pressed is at least 24 pixels wide, and the
 * stage 672. Two of the last ones wait for somebody.
 */
const many = Array.from({ length: 30 }, (_, index) => ({
  id: String(index),
  label: `Area ${index + 1}`,
  href: `#area-${index + 1}`,
  ...(index > 27 && { count: 3 }),
  ...(index > 7 && { group: "Administration" }),
}));

/**
 * Waits for the button for the others, which may be fetched when it is wanted for the first time. In
 * a narrow window the areas are no row, and there is none.
 */
const others = () => {
  const isRow = () =>
    findParts(navList, "root").some(({ dataset }) => dataset.arrangement === "row");
  const waits = () => isRow() && findParts(navList, "more").length === 0;
  return poll(waits, { message: "a row without its button", turns: 100 }).toBe(false);
};

const isShown = (element: Element) => element.checkVisibility();
const shown = () => findParts(navList, "entry").filter(isShown);
const words = (elements: readonly Element[]) =>
  elements.map((element) => element.querySelector('[data-livery="nav-list.label"]')?.textContent);

export const navListSuite = defineSuite(navList, {
  base,
  samples: { current: "machines" },
  reach: {
    group: {},
    heading: {},
    toggle: collapsible,
    mark: collapsible,
    open: collapsible,
    icon: { props: { items: [...items, { ...items[0], id: "home", icon: "home" }] } },
    count: {},
    more: { props: { items: many }, around: inBar, act: others },
  },
  without: { group: plain, heading: plain, count: plain },
  checks: {
    slides: slidesCheck(navList, {
      part: "entry",
      from: { ...base, current: "overview" },
      to: { ...base, current: "alerts" },
    }),
    semantics: {
      requires: "is a landmark with a name that holds lists of links, those of a group named by it",
      async run(target) {
        await mount(target, "NavList", base);
        const root = getPart(navList, "root");
        expect(root).toHaveRole("navigation");
        expect(root).toHaveAccessibleName(base.label);
        for (const entry of findParts(navList, "entry")) {
          expect(entry).toHaveRole("link");
          expect(entry.closest("li")?.parentElement, "the list of an entry").toHaveRole("list");
        }
        const lists = findParts(navList, "list");
        expect(lists, "lists").toHaveLength(3);
        for (const [index, name] of ["Infrastructure", "Response"].entries()) {
          expect(lists[index + 1], "the name of a group").toHaveAccessibleName(name);
        }
      },
    },
    groups: {
      requires: "keeps the order of the entries, and puts neighbours of one group under its name",
      async run(target) {
        const last = { id: "help", label: "Help", href: "#help" };
        await mount(target, "NavList", { ...base, items: [...items, last] });
        const root = getPart(navList, "root");
        const wanted = [
          "Overview",
          "Infrastructure",
          "Machines",
          "Networks",
          "Response",
          "Alerts",
          "Help",
        ];
        const parts = '[data-livery="nav-list.heading"], [data-livery="nav-list.label"]';
        const found = [...root.querySelectorAll(parts)].map(({ textContent }) => textContent);
        expect(found, "names and headings").toEqual(wanted);
        const groups = findParts(navList, "group").map(
          (group) => group.querySelectorAll("a").length,
        );
        expect(groups, "entries of the groups").toEqual([2, 1]);
      },
    },
    current: {
      requires: "tells which page is the current one, and only that one, without colour alone",
      async run(target) {
        await mount(target, "NavList", { ...base, current: "machines" });
        const marked = document.querySelectorAll('[aria-current="page"]');
        expect(marked, "current pages").toHaveLength(1);
        expect(marked[0]?.textContent).toContain("Machines");
        await mount(target, "NavList", base);
        expect(document.querySelectorAll("[aria-current]"), "without one").toHaveLength(0);
      },
    },
    count: {
      requires:
        "reads the count after the name, as numbers are written in the language, and says nothing of 0",
      async run(target) {
        await mount(target, "NavList", base);
        const entry = findParts(navList, "entry")[1];
        const number = new Intl.NumberFormat(document.documentElement.lang || "en").format(1200);
        expect(entry, "the name of the entry").toHaveAccessibleName(`Machines ${number}`);
        await mount(target, "NavList", { ...base, items: [{ ...items[0], count: 0 }] });
        expect(findParts(navList, "count").length, "zero").toBe(0);
      },
    },
    icons: {
      requires: "begins all words at the same place when only some entries have an icon",
      async run(target) {
        const [first, ...others] = items;
        const some = [{ ...first, icon: "home" }, ...others];
        await mount(target, "NavList", { ...base, items: some });
        const starts = findParts(navList, "label").map((one) => one.getBoundingClientRect().left);
        expect(new Set(starts.map(Math.round)).size, "places where words begin").toBe(1);
      },
    },
    keyboard: {
      requires: "is gone through with Tab, link by link, in the order that is seen",
      async run(target) {
        await mount(target, "NavList", base);
        for (const entry of findParts(navList, "entry")) {
          await userEvent.tab();
          expect(document.activeElement, "focus after Tab").toBe(entry);
        }
      },
    },
    collapsible: {
      requires: "opens and closes groups by a press or from the keyboard, and says which are open",
      async run(target) {
        const props = { ...base, collapsible: true, current: "machines" };
        await mount(target, "NavList", props);
        expect(labels(), "at the start").toEqual(["Overview", "Machines", "Networks"]);
        const [infrastructure, response] = findParts(navList, "toggle");
        if (!infrastructure || !response) throw new Error("it has no toggle for every group");
        expect(response).toHaveRole("button");
        expect(response).toHaveAccessibleName("Response");
        expect(infrastructure).toHaveAttribute("aria-expanded", "true");
        expect(response).toHaveAttribute("aria-expanded", "false");

        await userEvent.click(response);
        expect(labels(), "after a press").toEqual(["Overview", "Machines", "Networks", "Alerts"]);
        expect(response).toHaveAttribute("aria-expanded", "true");
        await userEvent.keyboard("{Enter}");
        await poll(labels, { message: "after Enter" }).toEqual([
          "Overview",
          "Machines",
          "Networks",
        ]);
        await userEvent.keyboard(" ");
        expect(labels(), "after Space").toContain("Alerts");
        expect(document.activeElement, "focus").toBe(response);
      },
    },
    follow: {
      requires: "opens the group of the entry that becomes the current one, and closes none",
      async run(target) {
        const props = { ...base, collapsible: true, current: "machines" };
        const { update } = await mount(target, "NavList", props);
        await update({ ...props, current: "alerts" });
        expect(labels(), "the entries").toEqual(["Overview", "Machines", "Networks", "Alerts"]);
      },
    },
    row: {
      requires:
        "in the bar of a shell puts its entries beside each other, speaks the name of a group instead of showing it, and shows the current one, which is not the page itself",
      async run(target) {
        const props = { ...base, items: few, current: "machines" };
        await mount(target, "NavList", props, { around: inBar });
        await settled();
        const boxes = findParts(navList, "entry").map((entry) => entry.getBoundingClientRect());
        const middles = boxes.map(({ top, bottom }) => Math.round((top + bottom) / 2));
        expect(new Set(middles).size, "lines").toBe(1);
        const starts = boxes.map(({ left }) => left);
        const sorted = starts.toSorted((one, other) => one - other);
        const isRight = document.documentElement.dir === "rtl";
        expect(starts, "places in the row").toEqual(isRight ? sorted.reverse() : sorted);
        expect(findParts(navList, "heading"), "headings").toHaveLength(0);
        const lists = findParts(navList, "list");
        for (const [index, name] of ["Infrastructure", "Response"].entries()) {
          expect(lists[index + 1], "the name of a group").toHaveAccessibleName(name);
        }
        const marked = [...document.querySelectorAll("[aria-current]")];
        expect(words(marked), "what is current").toEqual(["Machines"]);
        expect(marked[0], "what it is").toHaveAttribute("aria-current", "true");
        await inEachLook(async (look) => {
          const seen = await picture();
          marked[0]?.removeAttribute("data-current");
          await settled();
          const changed = changedPixels(seen, await picture(), { contrast: 3 });
          marked[0]?.setAttribute("data-current", "");
          await settled();
          expect(changed, `${look}, pixels that show the current one`).toBeGreaterThanOrEqual(16);
        });
      },
    },
    rest: {
      requires:
        "in a row keeps the entries that have room and the current one, and opens the others from a button that says how many wait there",
      async run(target) {
        const props = { ...base, items: many, current: "10" };
        await mount(target, "NavList", props, { around: inBar });
        await others();
        await settled();
        const row = getPart(navList, "root").getBoundingClientRect();
        const seen = shown();
        for (const element of [...seen, getPart(navList, "more")]) {
          const { left, right } = element.getBoundingClientRect();
          expect(left, "start in the row").toBeGreaterThanOrEqual(row.left - 1);
          expect(right, "end in the row").toBeLessThanOrEqual(row.right + 1);
        }
        expect(words(seen).slice(0, 2), "what comes first").toEqual(["Area 1", "Area 2"]);
        expect(words(seen).at(-1), "what stays").toBe("Area 11");
        const button = getPart(navList, "more").querySelector("button");
        if (!button) throw new Error("there is no button for the others");
        expect(button, "the name of the button").toHaveAccessibleName(/\S.*6/);

        await userEvent.click(button);
        await settled();
        const [list] = there(document.querySelectorAll("nav")).filter(
          (nav) => nav !== getPart(navList, "root"),
        );
        const waiting = [...(list?.querySelectorAll('[data-livery="nav-list.entry"]') ?? [])];
        const all = many.map(({ label }) => label);
        const left = all.filter((label) => !words(seen).includes(label));
        expect(words(waiting), "what the button opens").toEqual(left);
        const before = location.href;
        try {
          if (waiting[0]) await userEvent.click(waiting[0]);
          await poll(() => there(document.querySelectorAll("nav")).length, {
            message: "lists after a link was followed",
          }).toBe(1);
        } finally {
          history.replaceState(null, "", before);
        }

        await mount(target, "NavList", { ...base, items: many.slice(0, 3) }, { around: inBar });
        await settled();
        expect(findParts(navList, "more"), "buttons for nothing").toHaveLength(0);
      },
    },
    empty: {
      requires: "is not there without entries",
      async run(target) {
        await mount(target, "NavList", { ...base, items: [] });
        expect(findParts(navList, "root"), "lists without entries").toHaveLength(0);
      },
    },
  },
});
