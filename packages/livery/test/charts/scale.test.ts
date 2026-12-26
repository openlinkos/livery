import { expect, test } from "vitest";
import { valueScale } from "../../dist/charts/scale.js";

const number = { measure: "number" } as const;
const ends = ({ from, to }: { from: number; to: number }) => [from, to];

test("starts at zero and ends above the highest value", () => {
  const scale = valueScale({ lowest: 380, highest: 640 }, number, 4);
  expect(ends(scale)).toEqual([0, 800]);
  expect(scale.ticks).toEqual([0, 200, 400, 600, 800]);
  expect(scale.share(400)).toBe(0.5);
});

test("goes below zero with the values", () => {
  expect(ends(valueScale({ lowest: -30, highest: 80 }, number, 4))).toEqual([-40, 80]);
  expect(ends(valueScale({ lowest: -28, highest: -5 }, number, 4))).toEqual([-30, 0]);
});

test("keeps to min and max as far as the values allow", () => {
  const percent = { measure: "percent" } as const;
  expect(ends(valueScale({ lowest: 99.2, highest: 100, min: 99, max: 100 }, percent, 4))).toEqual([
    99, 100,
  ]);
  expect(valueScale({ lowest: 12, highest: 80, max: 100 }, percent, 4).to).toBe(100);
  expect(valueScale({ lowest: 98.4, highest: 100, min: 99, max: 100 }, percent, 4).from).toBe(98);
  expect(valueScale({ lowest: 12, highest: 130, max: 100 }, percent, 4).to).toBe(150);
});

test("has a height when all values are the same", () => {
  expect(ends(valueScale({ lowest: 0, highest: 0 }, number, 4))).toEqual([0, 1]);
  const same = valueScale({ lowest: 5, highest: 5, min: 5 }, number, 4);
  expect(same.to).toBeGreaterThan(same.from);
});

test("is round in the unit that is written", () => {
  const minutes = valueScale({ lowest: 0, highest: 400 }, { measure: "seconds" }, 4);
  expect(minutes.ticks.map((tick) => tick / 60)).toEqual([0, 2, 4, 6, 8]);
  const gigabytes = valueScale({ lowest: 0, highest: 7.3e9 }, { measure: "bytes" }, 4);
  expect(gigabytes.ticks).toEqual([0, 2e9, 4e9, 6e9, 8e9]);
});
