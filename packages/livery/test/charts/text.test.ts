import { expect, test } from "vitest";
import { fitLabels, placeNames, roughWidth } from "../../dist/charts/text.js";

test("Chinese is wider than the same number of Latin letters", () => {
  expect(roughWidth("维护", 12)).toBe(24);
  expect(roughWidth("ab", 12)).toBeLessThan(16);
});

test("there are as many labels as fit, and none that would be cut", () => {
  const every = (width: number) => (most: number) =>
    Array.from({ length: most + 1 }, (_, index) => ({ at: (index * 300) / most, width }));
  const places = (width: number) => fitLabels(every(width), 300).map(({ at }) => at);
  expect(places(40)).toEqual([50, 100, 150, 200, 250]);
  expect(places(90)).toEqual([100, 200]);
  expect(places(400)).toEqual([]);
});

test("a name has the room until the next one", () => {
  const [first, second] = placeNames(
    [
      { at: 10, width: 200 },
      { at: 100, width: 60 },
    ],
    300,
  );
  expect(first).toMatchObject({ from: 10, room: 82 });
  expect(second).toMatchObject({ from: 100, room: 200 });
});

test("a name at the end stands before its place, and one without room is left out", () => {
  expect(placeNames([{ at: 295, width: 80 }], 300)).toMatchObject([{ from: 220, room: 80 }]);
  const close = [
    { at: 10, width: 80 },
    { at: 30, width: 80 },
    { at: 500, width: 80 },
  ];
  expect(placeNames(close, 300).map(({ at }) => at)).toEqual([30]);
});

test("a name ends at its place when the next one is too close to begin there", () => {
  const close = [
    { at: 200, width: 90 },
    { at: 210, width: 40 },
  ];
  expect(placeNames(close, 300)).toMatchObject([
    { from: 110, room: 90 },
    { from: 210, room: 90 },
  ]);
});
