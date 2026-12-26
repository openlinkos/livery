import { describe, expect, test, vi } from "vitest";
import { changeOf, figureParts, scaleWriter, writeFigure } from "../../dist/foundation/figures.js";

type Measure = Parameters<typeof writeFigure>[1]["measure"];
const write = (value: number, measure: Measure, unit?: string, locale = "en") =>
  writeFigure(value, { measure, unit }, locale).replaceAll("\u00a0", " ");

describe("a figure", () => {
  test("keeps the digits that matter", () => {
    expect(write(414.236, "number", "ms")).toBe("414.24 ms");
    expect(write(12.3456, "number")).toBe("12.35");
    expect(write(414.236e9, "bytes")).toBe("414 GB");
    expect(write(12.3456, "seconds")).toBe("12.3 sec");
    expect(write(0.012_34, "number")).toBe("0.0123");
    expect(write(1_284_332, "number")).toBe("1,284,332");
    expect(write(1_284_332, "number", undefined, "de")).toBe("1.284.332");
  });

  test("never rounds a percentage up to the whole", () => {
    expect(write(99.996, "percent")).toBe("99.99%");
    expect(write(99.95, "percent")).toBe("99.95%");
    expect(write(100, "percent")).toBe("100%");
    expect(write(42.35, "percent")).toBe("42.4%");
  });

  test("writes a percentage as it was given", () => {
    const given = Array.from({ length: 99 }, (_, index) => (9901 + index) / 100);
    expect(given.map((value) => write(value, "percent"))).toEqual(
      given.map((value) => `${value.toFixed(2)}%`),
    );
  });

  test("keeps the cents that it was given", () => {
    expect(write(129.99, "number", "€")).toBe("129.99 €");
    expect(write(1234.56, "number", "€")).toBe("1,234.56 €");
    expect(write(-1234.56, "number")).toBe("-1,234.56");
    expect(write(9.996, "number")).toBe("9.99");
  });

  test.each([
    [99.98, "percent", "99.98%"],
    [99.996, "percent", "99.99%"],
    [99.999_999, "percent", "99.99%"],
    [100.04, "percent", "100.04%"],
    [100.001, "percent", "100.01%"],
    [99.996, "number", "99.99"],
    [0.9996, "number", "0.999"],
    [999.996, "number", "999.99"],
    [999.6e9, "bytes", "999.6 GB"],
    [59.96, "seconds", "59.96 sec"],
    [23.99 * 3600, "seconds", "23.99 hr"],
    [99.96, "seconds", "1.67 min"],
    [0.000_04, "percent", "0.00004%"],
    [-99.996, "number", "-99.99"],
  ] as const)(
    "does not write %s, %s, as something that it has not reached",
    (value, measure, is) => {
      expect(write(value, measure)).toBe(is);
    },
  );

  test("does not reach what it is measured against either", () => {
    const of = (value: number, whole: number, measure: Measure) =>
      writeFigure(value, { measure }, "en", { whole }).replaceAll("\u00a0", " ");
    expect(of(249.7e9, 250e9, "bytes")).toBe("249.7 GB");
    expect(of(250.2e9, 250e9, "bytes")).toBe("250.2 GB");
    expect(of(250e9, 250e9, "bytes")).toBe("250 GB");
    expect(of(7.4999, 7.5, "number")).toBe("7.49");
  });

  test("writes money with the digits of its currency", () => {
    expect(write(129.5, "money", "EUR")).toBe("€129.50");
    expect(write(129.5, "money", "EUR", "de")).toBe("129,50 €");
    expect(write(1200, "money", "JPY")).toBe("¥1,200");
    expect(write(0.0042, "money", "USD")).toBe("$0.0042");
    expect(write(0, "money", "USD")).toBe("$0.00");
    expect(figureParts(5, { measure: "money", unit: "USD" }, "en")[0]).toEqual({
      unit: true,
      text: "$",
    });
  });

  test("says what a unit should have been, once", () => {
    const said = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(write(99.98, "number", "%")).toBe("99.98 %");
    write(99.98, "number", "%");
    write(5, "number", "$");
    expect(write(5.5, "money", "£")).toBe("5.5 £");
    const words = said.mock.calls.map(([text]) => String(text));
    said.mockRestore();
    expect(words).toEqual([
      expect.stringContaining('measure="percent"'),
      expect.stringContaining('unit="USD"'),
      expect.stringContaining('unit="GBP"'),
    ]);
  });

  test("has the largest unit of which there is one", () => {
    expect(write(0, "bytes")).toBe("0 kB");
    expect(write(512, "bytes")).toBe("512 B");
    expect(writeFigure(512, { measure: "bytes" }, "fr")).toBe("512\u202fo");
    expect(write(999_960, "bytes")).toBe("999.96 kB");
    expect(write(1_000_000, "bytes")).toBe("1 MB");
    expect(write(1_536_000_000, "bytes")).toBe("1.54 GB");
    expect(write(0.414, "seconds")).toBe("414 ms");
    expect(write(90, "seconds")).toBe("1.5 min");
    expect(write(7200, "seconds", undefined, "zh-CN")).toBe("2小时");
  });

  test("comes in pieces, in the order of the language", () => {
    expect(figureParts(414, { measure: "number", unit: "ms" }, "en")).toEqual([
      { unit: false, text: "414" },
      { unit: false, text: "\u00a0" },
      { unit: true, text: "ms" },
    ]);
    expect(figureParts(42, { measure: "percent" }, "tr").map(({ text }) => text)).toEqual([
      "%",
      "42",
    ]);
  });
});

test("the figures of one scale share a unit", () => {
  const bytes = scaleWriter(8e9, { measure: "bytes" }, "en");
  expect([0, 2.5e9, 8e9].map(bytes)).toEqual(["0 GB", "2.5 GB", "8 GB"]);
  const many = scaleWriter(1_500_000, { measure: "number", unit: "requests" }, "en");
  expect([0, 500_000, 1_500_000].map(many)).toEqual(["0", "500K", "1.5M"]);
  const money = scaleWriter(1_500_000, { measure: "money", unit: "EUR" }, "en");
  expect([0, 500_000, 1_500_000].map(money)).toEqual(["€0", "€500K", "€1.5M"]);
});

test("a change is in percent of the old figure, and in points for a percentage", () => {
  const plain = { measure: "number" } as const;
  expect(changeOf(414, 380, plain, "en")).toEqual({ rises: 1, amount: "8.9%", points: false });
  expect(changeOf(200, 400, plain, "en")).toEqual({ rises: -1, amount: "50%", points: false });
  expect(changeOf(4, 1000, plain, "en").amount).toBe("99.6%");
  expect(changeOf(0, 1000, plain, "en").amount).toBe("100%");
  expect(changeOf(5, 5, plain, "en").rises).toBe(0);
  expect(changeOf(7, 0, plain, "en").amount).toBe("7");
  expect(changeOf(99.5, 99.9, { measure: "percent" }, "en")).toEqual({
    rises: -1,
    amount: "0.4",
    points: true,
  });
});
