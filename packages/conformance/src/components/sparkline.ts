import { sparkline } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { defineSuite } from "../suite.ts";

const base = { label: "Load", values: [3, 8, 5, 4], unit: "jobs" } as const;

const name = () => getPart(sparkline, "root").getAttribute("aria-label") ?? "";

/** The box of a drawing on the page. A line without height still has a place. */
const box = (part: "line" | "area" | "dot") => getPart(sparkline, part).getBoundingClientRect();

export const sparklineSuite = defineSuite(sparkline, {
  base,
  reach: {
    area: {},
    line: {},
    dot: {},
    empty: { props: { values: [null, null] } },
  },
  checks: {
    semantics: {
      requires: "is an image that says what it shows: first and last, lowest and highest",
      async run(target) {
        await mount(target, "Sparkline", base);
        const root = getPart(sparkline, "root");
        expect(root).toHaveRole("img");
        for (const text of ["Load", "3", "4", "8", "jobs"]) expect(name()).toContain(text);
      },
    },
    figures: {
      requires: "writes the figures as they are read, with the unit of what is measured",
      async run(target) {
        for (const [measure, value, text] of [
          ["percent", 99.996, "99.99%"],
          ["bytes", 1_536_000_000, "1.54 GB"],
          ["seconds", 0.414, "414 ms"],
        ] as const) {
          await mount(target, "Sparkline", { ...base, measure, values: [value, value] });
          expect(name().replaceAll(/\s/g, " "), measure).toContain(text);
        }
      },
    },
    empty: {
      requires: "says that nothing was measured when no value is known, and draws nothing",
      async run(target) {
        for (const values of [[], [null, null]]) {
          await mount(target, "Sparkline", { ...base, values });
          expect(name()).toMatch(/Load.*no data/);
          expect(findParts(sparkline, "line"), "lines").toHaveLength(0);
        }
      },
    },
    gaps: {
      requires: "leaves a gap where nothing was measured, and shows a value between two gaps",
      async run(target) {
        const segments = () => getPart(sparkline, "line").getAttribute("d")?.match(/M/g)?.length;
        await mount(target, "Sparkline", { ...base, values: [3, 8, 5, 4] });
        expect(segments(), "pieces without a gap").toBe(1);
        await mount(target, "Sparkline", { ...base, values: [3, 8, null, 5, 4] });
        expect(segments(), "pieces with a gap").toBe(2);
        await mount(target, "Sparkline", { ...base, values: [3, null, 8, null, 4] });
        const { width } = getPart(sparkline, "root").getBoundingClientRect();
        expect(box("dot").width, "from the first dot to the last").toBeGreaterThan(width * 0.9);
      },
    },
    peaks: {
      requires: "keeps the highest value of a very long course, and draws no more than it can show",
      async run(target) {
        const values = Array.from({ length: 20_000 }, (_, index) => (index === 7001 ? 900 : 1));
        await mount(target, "Sparkline", { ...base, values });
        expect(name()).toContain("900");
        const root = getPart(sparkline, "root").getBoundingClientRect();
        expect(box("line").top, "top of the line").toBeLessThan(root.top + root.height / 10);
        const length = getPart(sparkline, "line").getAttribute("d")?.length ?? 0;
        expect(length, "length of the path").toBeLessThan(30_000);
      },
    },
  },
});
