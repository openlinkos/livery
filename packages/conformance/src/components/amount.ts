import { amount } from "@openlinkos/livery-spec";
import { expect } from "vitest";
import { findParts, getPart, mount } from "../mount.ts";
import { defineSuite } from "../suite.ts";

const base = { value: 214, unit: "ms" };
/** What is read, with every kind of space as a plain one. */
const written = () => (getPart(amount, "root").textContent ?? "").replaceAll(/\s/g, " ");

export const amountSuite = defineSuite(amount, {
  base,
  apart: { measure: { props: { unit: "EUR" } } },
  reach: { unit: { props: { value: 47_300_000_000, measure: "bytes" } } },
  without: { unit: { props: { value: 1200, measure: "number", unit: undefined } } },
  checks: {
    written: {
      requires: "writes the figure as its measure says, with the digits that matter and the unit",
      async run(target) {
        for (const [props, wanted] of [
          [base, "214 ms"],
          [{ value: 18_402 }, "18,402"],
          [{ value: 47_300_000_000, measure: "bytes" }, "47.3 GB"],
          [{ value: 99.996, measure: "percent" }, "99.99%"],
          [{ value: 0.214, measure: "seconds" }, "214 ms"],
          [{ value: 660, measure: "seconds" }, "11 min"],
          [{ value: 0, unit: "requests" }, "0 requests"],
          [{ value: 129.5, measure: "money", unit: "EUR" }, "€129.50"],
        ] as const) {
          await mount(target, "Amount", props);
          expect(written(), JSON.stringify(props)).toBe(wanted);
        }
      },
    },
    rounding: {
      requires:
        "never rounds a figure into another meaning: to all of it, to the next unit, to nothing, or away the cents",
      async run(target) {
        for (const [props, wanted] of [
          [{ value: 129.99, unit: "€" }, "129.99 €"],
          [{ value: 1234.56 }, "1,234.56"],
          [{ value: 99.98, unit: "%" }, "99.98 %"],
          [{ value: 99.996, unit: "%" }, "99.99 %"],
          [{ value: 100.04, measure: "percent" }, "100.04%"],
          [{ value: 0.004, measure: "percent" }, "0.004%"],
          [{ value: 999_960, measure: "bytes" }, "999.96 kB"],
          [{ value: 59.96, measure: "seconds" }, "59.96 sec"],
        ] as const) {
          await mount(target, "Amount", props);
          expect(written(), JSON.stringify(props)).toBe(wanted);
        }
      },
    },
    unit: {
      requires: "names the unit as a part, and has no place to break before it",
      async run(target) {
        for (const [props, unit] of [
          [base, "ms"],
          [{ value: 660, measure: "seconds" }, "min"],
        ] as const) {
          await mount(target, "Amount", props);
          expect(findParts(amount, "unit").map(({ textContent }) => textContent)).toEqual([unit]);
          expect(getPart(amount, "root").textContent, "a line can break").not.toContain(" ");
        }
      },
    },
  },
});
