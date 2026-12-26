import { describe, expect, test } from "vitest";
import { readModel } from "../../dist/components/line-chart/model.js";

type Props = Parameters<typeof readModel>[0];
const read = (props: Props) => readModel(props, "UTC", "Other");
const at = (minute: number, second = 0) =>
  new Date(Date.UTC(2026, 2, 1, 12, minute, second)).toISOString();
const points = (...values: (number | null)[]) =>
  values.map((value, minute) => ({ at: at(minute), value }));
const row = (id: string, ...values: (number | null)[]) => ({
  id,
  label: id,
  points: points(...values),
});

test("the chart is as long as asked for, and else as long as the data", () => {
  const series = [row("a", 1, 2, 3)];
  expect(read({ series }).end - read({ series }).start).toBe(120_000);
  const day = read({ series, start: "2026-03-01T00:00:00Z", end: "2026-03-02T00:00:00Z" });
  expect(day.end - day.start).toBe(86_400_000);
  const one = read({ series: [row("a", 5)] });
  expect(one.end).toBeGreaterThan(one.start);
  expect(read({ series: [] })).toMatchObject({ hasData: false, stops: [] });
  expect(read({ series: [row("a", null)] }).hasData).toBe(false);
});

test("points are put into order, and those without a moment are left out", () => {
  const { stops } = read({
    series: [
      {
        id: "a",
        label: "a",
        points: [
          { at: at(2), value: 3 },
          { at: "never", value: 9 },
          { at: at(0), value: 1 },
          { at: at(1), value: Number.NaN },
        ],
      },
    ],
  });
  expect(stops.map(({ values }) => values)).toEqual([[1], [null], [3]]);
});

test("series that are measured a little apart are read together", () => {
  const { stops } = read({
    series: [
      row("a", 1, 2, 3),
      {
        id: "b",
        label: "b",
        points: [
          { at: at(0, 4), value: 10 },
          { at: at(2, 2), value: 30 },
        ],
      },
    ],
  });
  expect(stops.map(({ values }) => values)).toEqual([
    [1, 10],
    [2, undefined],
    [3, 30],
  ]);
});

test("parts stand on top of each other", () => {
  const { series, highest } = read({
    figures: "parts",
    series: [row("a", 1, 2), row("b", 10, null), row("c", 5, 5)],
  });
  expect(series.map(({ points }) => points.map(({ base, value }) => [base, value]))).toEqual([
    [
      [0, 1],
      [0, 2],
    ],
    [
      [1, 10],
      [0, null],
    ],
    [
      [11, 5],
      [2, 5],
    ],
  ]);
  expect(highest).toBe(16);
});

describe("more than six series", () => {
  const series = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id, index) => row(id, index, 1));

  test("are added up after the sixth when they can be", () => {
    const drawn = read({ series, figures: "parts" }).series;
    expect(drawn.map(({ label }) => label)).toEqual(["a", "b", "c", "d", "e", "f", "Other"]);
    expect(drawn.at(-1)?.points.map(({ value }) => value)).toEqual([13, 2]);
  });

  test("stay lines of their own when they are levels, in one colour", () => {
    const drawn = read({ series }).series;
    expect(drawn).toHaveLength(8);
    expect(drawn[6]?.paint).toEqual(drawn[7]?.paint);
    expect(drawn[5]?.paint).not.toEqual(drawn[6]?.paint);
  });
});

test("what happened belongs to the nearest moment, or is one itself", () => {
  const { stops } = read({
    series: [row("a", 1, 2, 3)],
    start: "2026-03-01T00:00:00Z",
    end: "2026-03-02T00:00:00Z",
    events: [
      { id: "near", label: "near", at: at(1, 20) },
      { id: "far", label: "far", at: "2026-03-01T03:00:00Z" },
      { id: "outside", label: "outside", at: "2026-02-01T03:00:00Z" },
    ],
    stretches: [{ id: "on", label: "on", start: at(1) }],
  });
  expect(stops.map(({ notes }) => notes.map(({ id }) => id))).toEqual([
    ["far"],
    [],
    ["near", "on"],
    ["on"],
  ]);
});

test("a long chart is read in a moment", () => {
  const many = Array.from({ length: 20_000 }, (_, index) => ({
    at: new Date(Date.UTC(2026, 0, 1) + index * 10_000).toISOString(),
    value: index % 100,
  }));
  const before = performance.now();
  const { stops } = read({
    series: ["a", "b", "c"].map((id) => ({ id, label: id, points: many })),
  });
  expect(stops).toHaveLength(20_000);
  expect(performance.now() - before).toBeLessThan(1000);
});
