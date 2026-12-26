import { split } from "@openlinkos/livery-spec";
import { createElement } from "react";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { getPart, mount } from "../mount.ts";
import { expectGrowing, placesIn, room } from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const base = { children: "The log", side: "The facts" };

/** Where the two parts are, whatever their order. */
function parts() {
  const root = getPart(split, "root");
  const all = placesIn(root);
  const place = (part: "main" | "side") => {
    const found = all[[...root.children].indexOf(getPart(split, part))];
    if (!found) throw new Error(`the part "${part}" is not beside the other one`);
    return found;
  };
  return { main: place("main"), side: place("side"), width: root.getBoundingClientRect().width };
}

export const splitSuite = defineSuite(split, {
  base,
  apart: {
    sideWidth: { around: room(1200) },
    gap: { around: room(1200) },
    sidePosition: { around: room(1200) },
  },
  checks: {
    sides: {
      requires: "puts the side part where `sidePosition` says, in the direction of the text",
      async run(target) {
        for (const dir of ["ltr", "rtl"] as const) {
          for (const sidePosition of ["start", "end"]) {
            await mount(target, "Split", { ...base, sidePosition }, { around: room(1200, dir) });
            const { main, side } = parts();
            const [first, second] = sidePosition === "start" ? [side, main] : [main, side];
            expect(second.top, `${sidePosition}, ${dir}, in one line`).toBeCloseTo(first.top, 0);
            expect(first.start, `${sidePosition}, ${dir}, the first`).toBeCloseTo(0, 0);
            expect(second.start, `${sidePosition}, ${dir}, the second`).toBeGreaterThan(
              first.width,
            );
            expect(second.end, `${sidePosition}, ${dir}, at the end`).toBeCloseTo(0, 0);
          }
        }
      },
    },
    width: {
      requires: "gives the side part a quarter, a third or a half of the width",
      async run(target) {
        for (const [sideWidth, share] of [
          ["quarter", 1 / 4],
          ["third", 1 / 3],
          ["half", 1 / 2],
        ] as const) {
          await mount(target, "Split", { ...base, sideWidth }, { around: room(1200) });
          const { main, side } = parts();
          const found = side.width / (side.width + main.width);
          expect(found, sideWidth).toBeCloseTo(share, 2);
        }
      },
    },
    room: {
      requires:
        "puts the part at the end under the part at the start when there is no room for both, each as wide as it is itself",
      async run(target) {
        for (const sidePosition of ["start", "end"]) {
          for (const sideWidth of Object.keys(split.props.sideWidth.values)) {
            const props = { ...base, sidePosition, sideWidth };
            await mount(target, "Split", props, { around: room(320) });
            const { main, side, width } = parts();
            const [above, below] = sidePosition === "start" ? [side, main] : [main, side];
            expect(below.top, `${sidePosition}, below`).toBeGreaterThan(above.bottom - 0.5);
            expect(main.width, `${sidePosition}, width of the main part`).toBeCloseTo(width, 0);
            expect(side.width, `${sidePosition}, width of the side part`).toBeCloseTo(width, 0);
          }
        }
      },
    },
    gap: {
      requires: "never puts less distance between parts that belong together less",
      async run(target) {
        const distances: Record<string, number> = {};
        for (const gap of Object.keys(split.props.gap.values)) {
          await mount(target, "Split", { ...base, gap }, { around: room(1200) });
          const { main, side } = parts();
          distances[gap] = side.start - main.width;
        }
        expectGrowing(distances);
      },
    },
    several: {
      requires: "keeps several things in one part as far apart as the two parts",
      async run(target) {
        const things = ["a", "b"].map((key) => createElement("section", { key }, key));
        for (const gap of Object.keys(split.props.gap.values)) {
          const props = { children: things, side: things, gap };
          await mount(target, "Split", props, { around: room(1200) });
          const { main, side } = parts();
          for (const part of ["main", "side"] as const) {
            const [first, second] = placesIn(getPart(split, part));
            const distance = (second?.top ?? 0) - (first?.bottom ?? 0);
            expect(distance, `${gap}, in the part ${part}`).toBeCloseTo(side.start - main.width, 0);
          }
        }
      },
    },
    focus: {
      requires: "is read and gone through with Tab in the order in which the parts are seen",
      async run(target) {
        const button = (name: string) => createElement("button", { type: "button" }, name);
        for (const width of [1200, 320]) {
          for (const sidePosition of ["start", "end"]) {
            const props = { children: button("main"), side: button("side"), sidePosition };
            await mount(target, "Split", props, { around: room(width) });
            const order: (string | null | undefined)[] = [];
            for (let step = 0; step < 2; step++) {
              await userEvent.tab();
              order.push(document.activeElement?.textContent);
            }
            const wanted = sidePosition === "start" ? ["side", "main"] : ["main", "side"];
            expect(order, `${sidePosition}, ${width} pixels`).toEqual(wanted);
          }
        }
      },
    },
  },
});
