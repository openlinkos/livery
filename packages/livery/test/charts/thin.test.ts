import { expect, test } from "vitest";
import { standsAlone, thin } from "../../dist/charts/thin.js";

test("a short row stays as it is", () => {
  expect(thin(4, () => 1, 100)).toEqual([0, 1, 2, 3]);
  expect(thin(0, () => 1, 100)).toEqual([]);
});

test("a long row keeps its peaks, its gaps and its ends", () => {
  const values: (number | null)[] = Array.from({ length: 100_000 }, (_, index) => index % 7);
  values[50_123] = 900;
  values[70_001] = -900;
  values[80_500] = null;
  const kept = thin(values.length, (index) => values[index], 200);
  expect(kept.length).toBeLessThanOrEqual(200 * 3 + 2);
  expect(kept).toEqual(expect.arrayContaining([0, 50_123, 70_001, 80_500, 99_999]));
  expect(kept).toEqual([...kept].sort((a, b) => a - b));
});

test("a value between two gaps stands alone", () => {
  const values = [1, null, 2, null, 3, 4];
  const alone = values.map((_, index) => standsAlone(index, (at) => values[at]));
  expect(alone).toEqual([true, false, true, false, false, false]);
});
