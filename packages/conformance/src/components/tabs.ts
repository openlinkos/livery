import { tabs } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { room } from "../shared/boxes.ts";
import { slidesCheck } from "../shared/moves.ts";
import { defineSuite, recorder } from "../suite.ts";

const views = [
  { id: "request", label: "Request", children: "GET /health" },
  { id: "response", label: "Response", children: "200 OK", count: 3 },
  { id: "headers", label: "Headers", children: "Accept: */*", count: 0 },
] as const;
const pages = views.map(({ id, label }) => ({ id, label, href: `#${id}` }));
const base = { label: "Example", items: views };

/** The words of the entries that are marked as the current one. */
const current = () =>
  findParts(tabs, "entry")
    .filter((entry) => entry.hasAttribute("data-current"))
    .map((entry) => entry.querySelector('[data-livery="tabs.label"]')?.textContent);

const shown = () => getPart(tabs, "panel").textContent;

export const tabsSuite = defineSuite(tabs, {
  base,
  samples: { value: "response" },
  reach: {
    count: {},
    panel: {},
    current: {},
  },
  without: {
    count: { props: { items: [{ id: "a", label: "Overview", children: "Up." }] } },
    panel: { props: { items: [{ id: "a", label: "Overview", href: "#a" }] } },
  },
  checks: {
    slides: slidesCheck(tabs, {
      part: "entry",
      from: { ...base, value: "request" },
      to: { ...base, value: "response" },
    }),
    semantics: {
      requires: "is a named list of tabs, of which one is selected and names the view",
      async run(target) {
        await mount(target, "Tabs", base);
        const list = getPart(tabs, "list");
        expect(list).toHaveRole("tablist");
        expect(list, "the name of the list").toHaveAccessibleName(base.label);
        const entries = findParts(tabs, "entry");
        for (const [index, entry] of entries.entries()) {
          expect(entry).toHaveRole("tab");
          expect(entry, "selected").toHaveAttribute("aria-selected", String(index === 0));
        }
        const panel = getPart(tabs, "panel");
        expect(panel).toHaveRole("tabpanel");
        expect(panel, "the name of the view").toHaveAccessibleName("Request");
        expect(entries[1], "the count in the name").toHaveAccessibleName("Response 3");
        expect(entries[2], "zero in the name").toHaveAccessibleName("Headers 0");
      },
    },
    start: {
      requires: "shows the first view, or the one that `defaultValue` names",
      async run(target) {
        await mount(target, "Tabs", base);
        expect(current()).toEqual(["Request"]);
        expect(shown(), "without a default").toBe("GET /health");
        await mount(target, "Tabs", { ...base, defaultValue: "headers" });
        expect(current()).toEqual(["Headers"]);
        expect(shown(), "with a default").toBe("Accept: */*");
      },
    },
    choose: {
      requires: "shows the view that is pressed, takes the other one away, and gives its `id` once",
      async run(target) {
        const changes = recorder<string>();
        await mount(target, "Tabs", { ...base, onValueChange: changes.call });
        expect(changes.values, "before anything was chosen").toEqual([]);
        const [, second] = findParts(tabs, "entry");
        if (second) await userEvent.click(second);
        expect(shown(), "the view").toBe("200 OK");
        expect(findParts(tabs, "panel"), "views on the page").toHaveLength(1);
        expect(changes.values, "what it gives").toEqual(["response"]);
      },
    },
    keyboard: {
      requires: "is one stop for Tab, and arrows, Home and End show the views",
      async run(target) {
        const root = document.documentElement;
        const { lang, dir } = root;
        try {
          for (const [language, direction, next, previous] of [
            ["en", "ltr", "{ArrowRight}", "{ArrowLeft}"],
            ["ar", "rtl", "{ArrowLeft}", "{ArrowRight}"],
          ] as const) {
            root.lang = language;
            root.dir = direction;
            const button = createElement("button", { type: "button" }, "after");
            await mount(target, "Tabs", base, {
              around: (element) => createElement("div", {}, element, button),
            });
            const entries = findParts(tabs, "entry");
            await userEvent.tab();
            expect(document.activeElement, "focus after Tab").toBe(entries[0]);
            for (const [key, index] of [
              [next, 1],
              ["{End}", 2],
              [next, 0],
              [previous, 2],
              ["{Home}", 0],
            ] as const) {
              await userEvent.keyboard(key);
              const after = `after ${key}, ${direction}`;
              expect(document.activeElement, `focus ${after}`).toBe(entries[index]);
              expect(shown(), `the view ${after}`).toBe(views[index].children);
            }
            await userEvent.tab();
            expect(document.activeElement, "focus after Tab again").toBe(getPart(tabs, "panel"));
            await userEvent.tab();
            expect(document.activeElement?.textContent, "focus after the view").toBe("after");
          }
          // A view with something to press needs no stop of its own.
          const button = createElement("button", { type: "button" }, "Restart");
          await mount(target, "Tabs", {
            ...base,
            items: [{ id: "a", label: "A", children: button }],
          });
          await userEvent.click(getPart(tabs, "entry"));
          await userEvent.tab();
          const inside = getPart(tabs, "panel").querySelector("button");
          expect(document.activeElement, "focus after Tab into a view").toBe(inside);
        } finally {
          root.lang = lang;
          root.dir = dir;
        }
      },
    },
    controlled: {
      requires: "with `value`, shows what the project says and nothing else",
      async run(target) {
        const changes = recorder<string>();
        const props = { ...base, value: "request", onValueChange: changes.call };
        const { update } = await mount(target, "Tabs", props);
        const [, second] = findParts(tabs, "entry");
        if (second) await userEvent.click(second);
        expect(changes.values).toEqual(["response"]);
        expect(shown(), "before the project answers").toBe("GET /health");
        await update({ ...props, value: "response" });
        expect(shown(), "after it has answered").toBe("200 OK");
      },
    },
    missing: {
      requires: "shows the first view when the one that was shown is gone",
      async run(target) {
        const { update } = await mount(target, "Tabs", { ...base, defaultValue: "headers" });
        await update({ ...base, items: views.slice(0, 2) });
        expect(current()).toEqual(["Request"]);
        expect(shown(), "the view").toBe("GET /health");
      },
    },
    pages: {
      requires: "with addresses, is a named landmark with links, of which one is the current page",
      async run(target) {
        const props = { label: "api-gateway", items: pages, value: "response" };
        await mount(target, "Tabs", props);
        const landmark = getPart(tabs, "root").querySelector("nav");
        expect(landmark, "a landmark").not.toBeNull();
        expect(landmark, "its name").toHaveAccessibleName("api-gateway");
        const entries = findParts(tabs, "entry");
        for (const [index, entry] of entries.entries()) {
          expect(entry).toHaveRole("link");
          expect(entry.getAttribute("href")).toBe(pages[index]?.href);
        }
        const marked = document.querySelectorAll('[aria-current="page"]');
        expect([...marked], "the current page").toEqual([entries[1]]);
        expect(current()).toEqual(["Response"]);
        expect(findParts(tabs, "panel"), "views").toHaveLength(0);
        for (const entry of entries) {
          await userEvent.tab();
          expect(document.activeElement, "focus after Tab").toBe(entry);
        }
      },
    },
    room: {
      requires: "shows all entries in little room, in more lines",
      async run(target) {
        await mount(target, "Tabs", base, { around: room(180) });
        const places = findParts(tabs, "entry").map((entry) => entry.getBoundingClientRect());
        const outer = getPart(tabs, "root").getBoundingClientRect();
        for (const { right } of places) {
          expect(right, "the end of an entry").toBeLessThanOrEqual(outer.right + 0.5);
        }
        expect(new Set(places.map(({ top }) => top)).size, "lines").toBeGreaterThan(1);
      },
    },
  },
});
