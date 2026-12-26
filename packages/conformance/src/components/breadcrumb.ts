import { breadcrumb } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { findParts, getPart, mount } from "../mount.ts";
import { room } from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const items = [
  { id: "projects", label: "Projects", href: "#projects" },
  { id: "production", label: "production", href: "#production" },
  { id: "machines", label: "Machines", href: "#machines" },
] as const;

export const breadcrumbSuite = defineSuite(breadcrumb, {
  base: { items },
  reach: { separator: {} },
  without: { separator: { props: { items: items.slice(0, 1) } } },
  checks: {
    semantics: {
      requires: "is a landmark with a name that holds a list with one link for every page",
      async run(target) {
        await mount(target, "Breadcrumb", { items });
        const root = getPart(breadcrumb, "root");
        expect(root).toHaveRole("navigation");
        expect(root, "the name of the landmark").toHaveAccessibleName(/\S/);
        expect(getPart(breadcrumb, "list")).toHaveRole("list");
        for (const [index, entry] of findParts(breadcrumb, "entry").entries()) {
          expect(entry).toHaveRole("listitem");
          const links = entry.querySelectorAll("a");
          expect(links, "links in an entry").toHaveLength(1);
          expect(links[0]).toHaveAccessibleName(items[index]?.label);
          expect(links[0]?.getAttribute("href")).toBe(items[index]?.href);
        }
      },
    },
    separators: {
      requires: "has a separator between the entries that is not read",
      async run(target) {
        await mount(target, "Breadcrumb", { items });
        const separators = findParts(breadcrumb, "separator");
        expect(separators, "separators").toHaveLength(items.length - 1);
        const names = items.map(({ label }) => label).join("");
        expect(getPart(breadcrumb, "root").textContent, "what is read").toBe(names);
      },
    },
    keyboard: {
      requires: "is gone through with Tab, from the highest page to the nearest",
      async run(target) {
        await mount(target, "Breadcrumb", { items });
        for (const { label } of items) {
          await userEvent.tab();
          expect(document.activeElement?.textContent, "focus after Tab").toBe(label);
        }
      },
    },
    wrap: {
      requires: "shows every entry in little room, in more lines, far enough apart for a finger",
      async run(target) {
        await mount(target, "Breadcrumb", { items }, { around: room(130) });
        const links = findParts(breadcrumb, "entry").map((entry) => entry.querySelector("a"));
        const places = links.map((link) => link?.getBoundingClientRect() ?? new DOMRect());
        const lines = [...new Set(places.map(({ top }) => Math.round(top)))];
        expect(lines.length, "lines").toBeGreaterThan(1);
        const [first = 0, second = 0] = lines;
        expect(second - first, "distance of the lines").toBeGreaterThanOrEqual(24);
        for (const { width } of places) expect(width, "width of a link").toBeGreaterThan(0);
      },
    },
    empty: {
      requires: "is not there without entries",
      async run(target) {
        await mount(target, "Breadcrumb", { items: [] });
        expect(findParts(breadcrumb, "root"), "landmarks without entries").toHaveLength(0);
      },
    },
  },
});
