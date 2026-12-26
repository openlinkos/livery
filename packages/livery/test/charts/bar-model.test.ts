import { expect, test } from "vitest";
import { readModel } from "../../dist/components/bar-chart/model.js";

type Props = Parameters<typeof readModel>[0];
const read = (props: Omit<Props, "label">) =>
  readModel({ label: "Amounts", ...props } as Props, "UTC", "Other");
const spans = ({ entries }: ReturnType<typeof read>) =>
  entries.map(({ tracks }) => tracks.map((bars) => bars.map(({ from, to }) => [from, to])));

test("one amount to an entry is one bar, and none for zero", () => {
  const model = read({
    items: [
      { id: "a", label: "a", value: 7 },
      { id: "b", label: "b", value: 0 },
      { id: "c", label: "c", value: null },
    ],
  });
  expect(spans(model)).toEqual([[[[0, 7]]], [[]], [[]]]);
  expect(model.entries.map(({ total }) => total)).toEqual([7, 0, null]);
  expect(model.hasData).toBe(true);
});

const series = ["x", "y", "z"].map((id) => ({ id, label: id }));

test("parts stand on top of each other, on both sides of zero", () => {
  const items = [{ id: "a", label: "a", values: { x: 3, y: -2, z: 4 } }];
  const model = read({ items, series, figures: "parts" });
  expect(spans(model)).toEqual([
    [
      [
        [0, 3],
        [0, -2],
        [3, 7],
      ],
    ],
  ]);
  expect(model).toMatchObject({ lowest: -2, highest: 7 });
});

test("amounts stand beside each other, each in its place", () => {
  const items = [{ id: "a", label: "a", values: { x: 3, z: 4 } }];
  const model = read({ items, series, figures: "amounts" });
  expect(spans(model)).toEqual([[[[0, 3]], [], [[0, 4]]]]);
  // What is left out is nothing, and that is known.
  expect(model.entries[0]?.amounts).toEqual([3, 0, 4]);
});

test("the seventh series and all after it are one", () => {
  const many = ["a", "b", "c", "d", "e", "f", "g", "h"].map((id) => ({ id, label: id }));
  const model = read({
    items: [{ id: "1", label: "1", values: { a: 1, g: 2, h: 3 } }],
    series: many,
  });
  expect(model.groups.map(({ label }) => label)).toEqual(["a", "b", "c", "d", "e", "f", "Other"]);
  expect(model.entries[0]?.amounts.at(-1)).toBe(5);
});

test("an interval ends where the next one begins, and the last one is as long as the others", () => {
  const items = ["2026-01-01", "2026-02-01", "2026-03-01"].map((start) => ({
    id: start,
    start,
    value: 1,
  }));
  const ends = read({ items }).entries.map(({ interval }) =>
    new Date(interval?.[1] ?? 0).toISOString().slice(0, 10),
  );
  expect(ends).toEqual(["2026-02-01", "2026-03-01", "2026-04-01"]);
});
