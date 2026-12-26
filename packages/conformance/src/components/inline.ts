import { inline } from "@openlinkos/livery-spec";
import { createElement } from "react";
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
const places = () => placesIn(getPart(inline, "root"));

export const inlineSuite = defineSuite(inline, {
  base: { children: "production" },
  apart: {
    gap: { props: { children: blocks() } },
    align: { props: { children: blocks() } },
    distribute: { props: { children: blocks() }, around: room(1200) },
  },
  checks: {
    order: {
      requires: "puts things beside each other in the direction of the text",
      async run(target) {
        for (const dir of ["ltr", "rtl"] as const) {
          await mount(
            target,
            "Inline",
            { children: things(small, small, small) },
            { around: room(300, dir) },
          );
          const found = places();
          expect(new Set(found.map(({ top }) => top)).size, `lines, ${dir}`).toBe(1);
          expect(found[0]?.start, `the first, ${dir}`).toBeCloseTo(0, 0);
          for (const [index, { start }] of found.slice(1).entries()) {
            expect(start, `order, ${dir}`).toBeGreaterThan(found[index]?.start ?? 0);
          }
        }
      },
    },
    wrap: {
      requires:
        "begins a new line when there is no room, and makes nothing wider than it is itself",
      async run(target) {
        const long = "db-primary eu-central-1a ".repeat(8);
        const children = [...things(small, small, small), createElement("div", { key: "a" }, long)];
        await mount(target, "Inline", { children }, { around: room(110) });
        const found = places();
        expect(new Set(found.map(({ top }) => top)).size, "lines").toBeGreaterThanOrEqual(3);
        for (const { end } of found) expect(end, "room at the end").toBeGreaterThanOrEqual(-0.5);
        const [first, , third] = found;
        expect(third?.top, "distance between lines").toBeGreaterThan(first?.bottom ?? 0);
      },
    },
    gap: {
      requires:
        "never puts less distance between things that belong together less, and none for none",
      async run(target) {
        const distances: Record<string, number> = {};
        for (const gap of Object.keys(inline.props.gap.values)) {
          await mount(target, "Inline", { gap, children: things(small, small) });
          distances[gap] = (places()[1]?.start ?? 0) - 40;
        }
        expectGrowing(distances);
      },
    },
    align: {
      requires:
        "lines things up at the top, in the middle, at the bottom, or on the line of the text",
      async run(target) {
        const tall = { inlineSize: 40, blockSize: 60 };
        for (const [align, top] of [
          ["start", 0],
          ["center", 20],
          ["end", 40],
        ] as const) {
          await mount(target, "Inline", { align, children: things(tall, small) });
          expect(places()[1]?.top, align).toBeCloseTo(top, 0);
        }
        const large = { fontSize: 40, lineHeight: "60px" };
        const plain = { fontSize: 10, lineHeight: "20px" };
        await mount(target, "Inline", { align: "baseline", children: things(large, plain) });
        const [one, other] = places();
        expect(other?.top, "baseline, above it").toBeGreaterThan(5);
        expect((one?.bottom ?? 0) - (other?.bottom ?? 0), "baseline, below it").toBeGreaterThan(1);
      },
    },
    distribute: {
      requires: "leaves the room that is left where `distribute` says",
      async run(target) {
        for (const [distribute, first, last] of [
          ["start", 0, undefined],
          ["end", undefined, 0],
          ["between", 0, 0],
        ] as const) {
          const children = things(small, small);
          await mount(target, "Inline", { distribute, children }, { around: room(300) });
          const [one, other] = places();
          if (first === 0) expect(one?.start, `${distribute}, before it`).toBeCloseTo(0, 0);
          else expect(one?.start, `${distribute}, before it`).toBeGreaterThan(150);
          if (last === 0) expect(other?.end, `${distribute}, after it`).toBeCloseTo(0, 0);
          else expect(other?.end, `${distribute}, after it`).toBeGreaterThan(150);
        }
      },
    },
    nothing: {
      requires: "takes no room and leaves no gap when nothing is in it",
      run: (target) => expectNoGapWhenEmpty(target, "Inline"),
    },
  },
});
