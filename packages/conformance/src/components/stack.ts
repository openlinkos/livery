import { stack } from "@openlinkos/livery-spec";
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

const small = { inlineSize: 40, blockSize: 20 };
const places = () => placesIn(getPart(stack, "root"));

export const stackSuite = defineSuite(stack, {
  base: { children: "Name" },
  apart: {
    gap: { props: { children: blocks() } },
    align: { props: { children: blocks() }, around: room(1200) },
  },
  checks: {
    order: {
      requires: "puts things under each other, in their order, as wide as it is itself",
      async run(target) {
        await mount(target, "Stack", { children: things({}, {}, {}) }, { around: room(300) });
        const found = places();
        expect(found.map(({ width }) => Math.round(width))).toEqual([300, 300, 300]);
        for (const [index, place] of found.slice(1).entries()) {
          const distance = place.top - (found[index]?.bottom ?? 0);
          expect(distance, "distance").toBeGreaterThan(0);
        }
      },
    },
    gap: {
      requires:
        "never puts less distance between things that belong together less, and none for none",
      async run(target) {
        const distances: Record<string, number> = {};
        for (const gap of Object.keys(stack.props.gap.values)) {
          await mount(target, "Stack", { gap, children: things(small, small) });
          const [one, other] = places();
          distances[gap] = (other?.top ?? 0) - (one?.bottom ?? 0);
        }
        expectGrowing(distances);
      },
    },
    align: {
      requires:
        "lines things up at the start, in the middle or at the end of the direction of text",
      async run(target) {
        for (const dir of ["ltr", "rtl"] as const) {
          for (const align of ["start", "center", "end"]) {
            await mount(
              target,
              "Stack",
              { align, children: things(small) },
              { around: room(300, dir) },
            );
            const [{ start, end } = { start: Number.NaN, end: Number.NaN }] = places();
            const wanted = { start: 0, center: 130, end: 260 }[align] ?? Number.NaN;
            expect(start, `${align}, ${dir}, before it`).toBeCloseTo(wanted, 0);
            expect(end, `${align}, ${dir}, after it`).toBeCloseTo(260 - wanted, 0);
          }
        }
      },
    },
    nothing: {
      requires: "takes no room and leaves no gap when nothing is in it",
      run: (target) => expectNoGapWhenEmpty(target, "Stack"),
    },
  },
});
