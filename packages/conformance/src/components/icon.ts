import { icon, iconNames, icons } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { contrast } from "../color.ts";
import { findParts, getPart, mount } from "../mount.ts";
import { picture, pixelAt } from "../picture.ts";
import { defineSuite } from "../suite.ts";

/** Line by line, whether each pixel of an element is drawn on. */
function inkOf(element: HTMLElement, shown: ImageData): boolean[][] {
  const { left, top, width, height } = element.getBoundingClientRect();
  const ground = pixelAt(shown, left - 2, top - 2);
  const across = [...Array(Math.round(width)).keys()];
  return [...Array(Math.round(height)).keys()].map((y) =>
    across.map((x) => {
      const ink = pixelAt(shown, left + x, top + y);
      return ink !== undefined && ground !== undefined && contrast(ink, ground) > 3;
    }),
  );
}

const differing = (one: readonly boolean[][], other: readonly boolean[][]) =>
  one.flat().filter((ink, index) => ink !== other.flat()[index]).length;

export const iconSuite = defineSuite(icon, {
  base: { name: "search" },
  checks: {
    semantics: {
      requires: "is a picture with its label, and hidden from assistive technology without one",
      async run(target) {
        await mount(target, "Icon", { name: "search" });
        expect(getPart(icon, "root").getAttribute("aria-hidden")).toBe("true");
        await mount(target, "Icon", { name: "machine", label: "Machine" });
        expect(getPart(icon, "root")).toHaveRole("img");
        expect(getPart(icon, "root")).toHaveAccessibleName("Machine");
      },
    },
    direction: {
      requires:
        "turns an icon with a direction around where the text runs from right to left, and no other",
      async run(target) {
        const turning = iconNames.filter((name) => "directional" in icons[name]);
        const names = [...turning, "search"] as const;
        // All of them in one picture for each direction.
        const drawn = async (dir: "ltr" | "rtl") => {
          await mount(
            target,
            "Icon",
            { name: names[0] },
            {
              around: (first, { Icon }) =>
                createElement(
                  "div",
                  { dir, style: { display: "flex", gap: 16 } },
                  first,
                  ...names.slice(1).map((name) => createElement(Icon, { key: name, name })),
                ),
            },
          );
          const shown = await picture();
          return findParts(icon, "root").map((root) => inkOf(root, shown));
        };
        const [before, after] = [await drawn("ltr"), await drawn("rtl")];
        expect(after, "icons").toHaveLength(names.length);
        for (const [index, name] of names.entries()) {
          const [one = [], other = []] = [before[index], after[index]];
          const mirrored = one.map((row) => row.toReversed());
          expect(differing(name === "search" ? one : mirrored, other), name).toBeLessThan(8);
          // Otherwise it would pass without being turned.
          if (name !== "search") expect(differing(one, other), name).toBeGreaterThan(8);
        }
      },
    },
    drawings: {
      requires: "draws something for every name",
      async run(target) {
        const { update } = await mount(target, "Icon", { name: "search" });
        for (const name of iconNames) {
          await update({ name });
          const paths = [...getPart(icon, "root").querySelectorAll("path")];
          const length = paths.reduce((sum, path) => sum + path.getTotalLength(), 0);
          expect(length, `length of the lines of "${name}"`).toBeGreaterThan(0);
        }
      },
    },
  },
});
