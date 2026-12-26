import { expect, test } from "vitest";
import { gaugeFigures, shareOf } from "../../dist/charts/gauge.js";

test("a share is never below nothing or above the whole", () => {
  expect([-5, 0, 16, 64, 70].map((value) => shareOf(value, 64))).toEqual([0, 0, 0.25, 1, 1]);
});

test("a limit of zero is full as soon as anything is used", () => {
  expect([shareOf(0, 0), shareOf(1, 0)]).toEqual([0, 1]);
});

test("without a limit the value is a percentage, unless it has a unit", () => {
  expect(gaugeFigures(42, undefined, { measure: "number" }, "en")).toEqual({ value: "42%" });
  expect(gaugeFigures(42, undefined, { measure: "number", unit: "°C" }, "en")).toEqual({
    value: "42\u00a0°C",
  });
});

test("the unit of a plain number is written once, that of an amount each time", () => {
  const files = { measure: "number", unit: "files" } as const;
  expect(gaugeFigures(3, 12, files, "en")).toEqual({ value: "3", max: "12\u00a0files" });
  expect(gaugeFigures(9e8, 12e8, { measure: "bytes" }, "en")).toEqual({
    value: "900 MB",
    max: "1.2 GB",
  });
});
