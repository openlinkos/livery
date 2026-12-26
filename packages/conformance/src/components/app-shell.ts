import type { AppShellProps, Implementation } from "@openlinkos/livery-spec";
import { appShell, constants } from "@openlinkos/livery-spec";
import { cloneElement, createElement, type ReactElement } from "react";
import { expect } from "vitest";
import { page, userEvent } from "vitest/browser";
import { type Around, findParts, getPart, mount, settled, there } from "../mount.ts";
import { defineSuite, recorder } from "../suite.ts";
import type { ConformanceTarget } from "../target.ts";
import { poll } from "../wait.ts";

const items = [
  { id: "overview", label: "Overview", href: "#overview" },
  { id: "machines", label: "Machines", href: "#machines" },
] as const;

const brand = { href: "#home", emphasis: "quiet", children: "Beacon" } as const;

const base = ({ Link, NavList }: Implementation) => ({
  children: "12 machines",
  brand: createElement(Link, brand),
  sidebar: createElement(NavList, { label: "Product", items, current: "machines" }),
});
const props = ({ components }: ConformanceTarget) => base(components);

const areaItems = [
  { id: "fleet", label: "Fleet", href: "#fleet" },
  { id: "access", label: "Access", href: "#access", count: 2 },
  { id: "people", label: "People", href: "#people", group: "Administration" },
] as const;

const areasOf = ({ NavList }: Implementation) =>
  createElement(NavList, { label: "Areas", items: areaItems, current: "fleet" });

/** The shell of a product that has areas. */
const withAreas: Around = (element, components) =>
  cloneElement(element as ReactElement<AppShellProps>, { areas: areasOf(components) });

/** The names of the lists of links in an element, in their order. */
const listsIn = (element: Element) =>
  there(element.querySelectorAll("nav")).map((nav) => nav.getAttribute("aria-label"));

const main = () => getPart(appShell, "main");

const button = (part: "menu" | "close") => {
  const found = getPart(appShell, part).querySelector("button");
  if (!found) throw new Error(`there is no button in "${part}"`);
  return found;
};

/** Makes the window too narrow for the sidebar and the areas, unless it is that already. */
async function narrow() {
  const widest = Number.parseFloat(constants.breakpoints.medium.value) * 16 - 1;
  if (window.innerWidth > widest) await page.viewport(widest, 800);
  const wide = () => [...findParts(appShell, "sidebar"), ...findParts(appShell, "areas")];
  await poll(() => wide().length).toBe(0);
}

/** Presses the button and waits for the drawer, which may be fetched when it is wanted first. */
async function openDrawer() {
  await userEvent.click(button("menu"));
  const drawers = () => findParts(appShell, "drawer").length;
  await poll(drawers, { message: "open drawers", turns: 100 }).toBe(1);
  await settled();
}

async function open() {
  await narrow();
  await openDrawer();
}

/** Presses the page behind the drawer, where the drawer does not reach. */
const pressBeside = () =>
  userEvent.click(getPart(appShell, "scrim"), { position: { x: 700, y: 400 } });

/** Waits until the drawer has gone, and says where the focus is then. */
async function focusAfterClosing() {
  await poll(() => findParts(appShell, "drawer").length, { message: "drawers" }).toBe(0);
  return document.activeElement;
}

export const appShellSuite = defineSuite(appShell, {
  base,
  samples: { actions: createElement("button", { type: "button" }, "Account") },
  reach: {
    skip: { act: () => userEvent.keyboard("{Tab}") },
    menu: {},
    areas: { around: withAreas },
    sidebar: {},
    scrim: { act: open },
    drawer: { act: open },
    close: { act: open },
    pages: { around: withAreas, act: open },
  },
  without: { menu: { props: { sidebar: undefined }, around: withAreas } },
  checks: {
    landmarks: {
      requires: "has one banner, one main part and one navigation, in the order that is seen",
      async run(target) {
        await mount(target, "AppShell", props(target));
        const bar = getPart(appShell, "bar");
        const main = getPart(appShell, "main");
        expect(bar).toHaveRole("banner");
        expect(main).toHaveRole("main");
        const found = [...document.querySelectorAll("header, nav, main")];
        expect(found, "landmarks").toEqual([bar, document.querySelector("nav"), main]);
      },
    },
    skip: {
      requires: "begins with a link that is seen while it has the focus and leads to the page",
      async run(target) {
        await mount(target, "AppShell", props(target));
        const skip = getPart(appShell, "skip");
        const seen = () => {
          const { left, top, width, height } = skip.getBoundingClientRect();
          return skip.contains(document.elementFromPoint(left + width / 2, top + height / 2));
        };
        expect(seen(), "seen before").toBe(false);
        await userEvent.tab();
        expect(skip.contains(document.activeElement), "the first stop for Tab").toBe(true);
        expect(seen(), "seen with the focus").toBe(true);
        const before = location.href;
        await userEvent.keyboard("{Enter}");
        expect(document.activeElement, "focus after Enter").toBe(getPart(appShell, "main"));
        expect(location.href, "the address").toBe(before);
      },
    },
    collapse: {
      requires: "puts the sidebar away and brings it back by the button, which says so",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "AppShell", { ...props(target), onCollapsedChange: changes.call });
        const menu = button("menu");
        expect(menu, "the button").toHaveAccessibleName(/\S/);
        expect(menu, "open at the start").toHaveAttribute("aria-expanded", "true");
        await userEvent.click(menu);
        expect(findParts(appShell, "sidebar"), "sidebars after a press").toHaveLength(0);
        expect(there(document.querySelectorAll("nav")), "what Tab could reach").toEqual([]);
        expect(menu).toHaveAttribute("aria-expanded", "false");
        expect(document.activeElement, "focus").toBe(menu);
        await userEvent.keyboard("{Enter}");
        expect(findParts(appShell, "sidebar"), "sidebars after Enter").toHaveLength(1);
        expect(changes.values, "what it gives").toEqual([true, false]);
      },
    },
    controlled: {
      requires: "with `collapsed`, does what the project says and nothing else",
      async run(target) {
        const changes = recorder<boolean>();
        const given = { ...props(target), onCollapsedChange: changes.call };
        const { update } = await mount(target, "AppShell", { ...given, collapsed: false });
        await userEvent.click(button("menu"));
        expect(changes.values, "what it gives").toEqual([true]);
        expect(findParts(appShell, "sidebar"), "before the project answers").toHaveLength(1);
        await update({ ...given, collapsed: true });
        expect(findParts(appShell, "sidebar"), "after it has answered").toHaveLength(0);
        await mount(target, "AppShell", { ...props(target), defaultCollapsed: true });
        expect(findParts(appShell, "sidebar"), "with a default").toHaveLength(0);
      },
    },
    drawer: {
      requires:
        "in a narrow window opens the navigation above the page, keeps the focus in it, and gives it back",
      async run(target) {
        const changes = recorder<boolean>();
        await mount(target, "AppShell", { ...props(target), onCollapsedChange: changes.call });
        await narrow();
        const menu = button("menu");
        expect(menu, "closed at the start").toHaveAttribute("aria-expanded", "false");
        for (const [how, close] of [
          ["Escape", () => userEvent.keyboard("{Escape}")],
          ["the button", () => userEvent.click(button("close"))],
          ["a press beside it", pressBeside],
        ] as const) {
          await openDrawer();
          const drawer = getPart(appShell, "drawer");
          expect(drawer).toHaveRole("dialog");
          expect(drawer, "the name of the drawer").toHaveAccessibleName(/\S/);
          await poll(() => drawer.contains(document.activeElement)).toBe(true);
          for (let step = 0; step < 6; step++) {
            await userEvent.tab();
            expect(drawer.contains(document.activeElement), "focus after Tab").toBe(true);
          }
          await close();
          expect(await focusAfterClosing(), `focus after ${how}`).toBe(menu);
        }
        expect(changes.values, "what it gives").toEqual([]);
      },
    },
    leave: {
      requires:
        "closes the drawer when a link in it is followed, and gives the focus to the page as it is",
      async run(target) {
        const children = createElement("div", { style: { blockSize: 3000 } }, "A long page");
        await mount(target, "AppShell", { ...props(target), children });
        const before = location.href;
        try {
          await open();
          const link = getPart(appShell, "drawer").querySelector("a");
          if (link) await userEvent.click(link);
          expect(await focusAfterClosing(), "focus").toBe(main());
          expect(window.scrollY, "how far the page has scrolled").toBe(0);
        } finally {
          history.replaceState(null, "", before);
        }
      },
    },
    long: {
      requires: "scrolls a navigation that is too long by itself, to the entry of this page first",
      async run(target) {
        const { NavList } = target.components;
        const many = Array.from({ length: 80 }, (_, index) => ({
          id: String(index),
          label: `Entry ${index}`,
          href: `#${index}`,
        }));
        const sidebar = createElement(NavList, { label: "Product", items: many, current: "70" });
        await mount(target, "AppShell", { ...props(target), sidebar });
        const element = getPart(appShell, "sidebar");
        const { height } = element.getBoundingClientRect();
        expect(height, "height").toBeLessThanOrEqual(window.innerHeight);
        const current = document.querySelector('[aria-current="page"]')?.getBoundingClientRect();
        expect(current?.bottom, "end of the current entry").toBeLessThan(window.innerHeight);
        expect(current?.top, "start of the current entry").toBeGreaterThan(0);
      },
    },
    scroll: {
      requires: "keeps the sidebar in the window while a long page scrolls",
      async run(target) {
        const children = createElement("div", { style: { blockSize: 3000 } }, "A long page");
        await mount(target, "AppShell", { ...props(target), children });
        window.scrollTo(0, 1500);
        try {
          expect(window.scrollY, "how far the page scrolls").toBe(1500);
          const { top } = getPart(appShell, "sidebar").getBoundingClientRect();
          expect(top, "the sidebar").toBeCloseTo(0, 0);
        } finally {
          window.scrollTo(0, 0);
        }
      },
    },
    height: {
      requires: "is at least as high as the window, and gives the page all of it that is left",
      async run(target) {
        const { Page } = target.components;
        const full = { width: "full", children: "A terminal" } as const;
        await mount(target, "AppShell", { ...props(target), children: createElement(Page, full) });
        const height = (element: Element | null) => element?.getBoundingClientRect().height ?? 0;
        const root = getPart(appShell, "root");
        expect(height(root), "the frame").toBeGreaterThanOrEqual(window.innerHeight);
        const rest = height(root) - height(getPart(appShell, "bar"));
        expect(height(main().firstElementChild), "the page").toBeCloseTo(rest, 0);
      },
    },
    areas: {
      requires:
        "shows the areas in the bar, and in a narrow window above the pages, with one current page and the area where it is",
      async run(target) {
        const given = { ...props(target), areas: areasOf(target.components) };
        await mount(target, "AppShell", given);
        const current = (value: string) =>
          there(document.querySelectorAll(`[aria-current="${value}"]`)).map(({ textContent }) =>
            textContent?.trim(),
          );
        expect(listsIn(getPart(appShell, "bar")), "lists in the bar").toEqual(["Areas"]);
        expect(listsIn(getPart(appShell, "sidebar")), "lists beside the page").toEqual(["Product"]);
        expect(current("page"), "current pages").toEqual(["Machines"]);
        expect(current("true"), "current areas").toEqual(["Fleet"]);

        await open();
        expect(listsIn(getPart(appShell, "bar")), "lists in a narrow bar").toEqual([]);
        const drawer = getPart(appShell, "drawer");
        expect(listsIn(drawer), "lists in the drawer").toEqual(["Areas", "Product"]);
        expect(current("true"), "current areas in the drawer").toEqual(["Fleet"]);

        await mount(target, "AppShell", { ...given, sidebar: undefined });
        await open();
        expect(listsIn(getPart(appShell, "drawer")), "lists without pages").toEqual(["Areas"]);
      },
    },
    still: {
      requires:
        "leaves the areas where they are when the sidebar is put away and when an area has none",
      async run(target) {
        const given = { ...props(target), areas: areasOf(target.components), collapsed: false };
        const { update } = await mount(target, "AppShell", given);
        await settled();
        const starts = () =>
          [...getPart(appShell, "areas").querySelectorAll("a")].map((link) =>
            Math.round(link.getBoundingClientRect().left),
          );
        const before = starts();
        await update({ ...given, collapsed: true });
        await settled();
        expect(starts(), "without the sidebar that was put away").toEqual(before);
        await update({ ...given, sidebar: undefined });
        await settled();
        expect(starts(), "in an area without pages").toEqual(before);
      },
    },
    without: {
      requires: "without a sidebar, has no button for it",
      async run(target) {
        await mount(target, "AppShell", { ...props(target), sidebar: undefined });
        const found = getPart(appShell, "bar").querySelectorAll("button");
        expect(found, "buttons in the bar").toHaveLength(0);
      },
    },
  },
});
