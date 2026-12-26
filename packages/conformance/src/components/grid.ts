import { grid } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { getPart, mount } from "../mount.ts";
import {
  blocks,
  expectGrowing,
  expectNoGapWhenEmpty,
  placesIn,
  room,
  things,
} from "../shared/boxes.ts";
import { defineSuite } from "../suite.ts";

const places = () => placesIn(getPart(grid, "root"));
const twelve = () => things(...Array.from({ length: 12 }, () => ({ minBlockSize: 20 })));

/** How many stand in the first line. */
const inFirstLine = () => places().filter(({ top }, _, [first]) => top === first?.top).length;

export const gridSuite = defineSuite(grid, {
  base: { children: "api-gateway" },
  apart: {
    gap: { props: { children: blocks() }, around: room(1200) },
    columns: { props: { children: blocks() }, around: room(1200) },
  },
  checks: {
    columns: {
      requires: "has as many columns as `columns` says where there is room, all of the same width",
      async run(target) {
        for (const columns of Object.keys(grid.props.columns.values)) {
          // A width at which the columns come out as fractions of a pixel as well.
          for (const width of [1200, 1111]) {
            await mount(target, "Grid", { columns, children: twelve() }, { around: room(width) });
            expect(inFirstLine(), `beside each other at ${width} pixels`).toBe(Number(columns));
            const widths = places().map((place) => place.width);
            expect(Math.max(...widths) - Math.min(...widths), "difference").toBeLessThan(0.5);
          }
        }
      },
    },
    room: {
      requires:
        "has fewer columns where there is less room, one in the end, and sticks out of none",
      async run(target) {
        for (const columns of Object.keys(grid.props.columns.values)) {
          let before = Number(columns);
          for (const width of [900, 600, 400, 200, 60]) {
            await mount(target, "Grid", { columns, children: twelve() }, { around: room(width) });
            const found = inFirstLine();
            expect(found, `beside each other at ${width} pixels`).toBeLessThanOrEqual(before);
            for (const { end } of places()) expect(end, "room at the end").toBeGreaterThan(-0.5);
            before = found;
          }
          expect(before, "beside each other at 60 pixels").toBe(1);
        }
      },
    },
    order: {
      requires:
        "fills a line in the direction of the text, and keeps the width when a line is not full",
      async run(target) {
        for (const dir of ["ltr", "rtl"] as const) {
          const children = things({}, {}, {}, {});
          await mount(target, "Grid", { columns: "3", children }, { around: room(1200, dir) });
          const [first, second, , fourth] = places();
          expect(first?.start, `the first, ${dir}`).toBeCloseTo(0, 0);
          expect(second?.start, `the second, ${dir}`).toBeGreaterThan(first?.width ?? 0);
          expect(fourth?.start, `the fourth, ${dir}`).toBeCloseTo(0, 0);
          expect(fourth?.width, `the width of the fourth, ${dir}`).toBeCloseTo(
            first?.width ?? 0,
            0,
          );
        }
      },
    },
    gap: {
      requires: "never puts less distance between things that belong together less, on both sides",
      async run(target) {
        const beside: Record<string, number> = {};
        const below: Record<string, number> = {};
        for (const gap of Object.keys(grid.props.gap.values)) {
          const props = { gap, columns: "2", children: things({}, {}, {}) };
          await mount(target, "Grid", props, { around: room(1200) });
          const [first, second, third] = places();
          beside[gap] = (second?.start ?? 0) - (first?.width ?? 0);
          below[gap] = (third?.top ?? 0) - (first?.bottom ?? 0);
        }
        expectGrowing(beside);
        expectGrowing(below);
      },
    },
    nothing: {
      requires: "takes no room and leaves no gap when nothing is in it",
      run: (target) => expectNoGapWhenEmpty(target, "Grid"),
    },
  },
});
