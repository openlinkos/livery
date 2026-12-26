import { expect, test } from "vitest";
import { clock, filmOf, isSameRecording, paceOf } from "../dist/components/terminal/recording.js";

const read = (...lines: readonly unknown[]) =>
  filmOf(lines.map((line) => (typeof line === "string" ? line : JSON.stringify(line))).join("\n"));
const third = { version: 3, term: { cols: 80, rows: 24 } };

test("in version 3 every time counts from the event before, also from one that is not shown", () => {
  const film = read(third, "# a comment", [1, "o", "a"], [2, "i", "key"], "", [0.5, "o", "b"]);
  expect(film).toMatchObject({ columns: 80, rows: 24, length: 3.5 });
  expect(film?.events).toEqual([
    [1, "a"],
    [3.5, "b"],
  ]);
});

test("in version 2 every time counts from the start", () => {
  const film = read({ version: 2, width: 10, height: 5 }, [1, "o", "a"], [2, "r", "20x6"]);
  expect(film?.events).toEqual([
    [1, "a"],
    [2, { columns: 20, rows: 6 }],
  ]);
});

test("the last event can come long before the end", () => {
  const film = read(third, [1, "o", "a"], [9, "x", "0"]);
  expect(film?.length).toBe(10);
  expect(film?.events).toHaveLength(1);
});

test("a file that was cut off is read as far as it goes, and one that is broken is not", () => {
  expect(read(third, [1, "o", "a"], '[1, "o", "cu')?.events).toHaveLength(1);
  expect(read(third, '[1, "o", "cu', [1, "o", "a"])).toBeUndefined();
});

test.each([
  ["nothing", ""],
  ["another file", "<!doctype html>"],
  ["another version", JSON.stringify({ version: 1, width: 80, height: 24 })],
  ["no size", JSON.stringify({ version: 3 })],
  ["an impossible size", JSON.stringify({ version: 2, width: 0, height: 24 })],
])("%s is no recording", (_, text) => {
  expect(filmOf(text)).toBeUndefined();
});

test("time in which nothing happens is played faster, and nothing is left out", () => {
  const film = read(third, [1, "o", "a"], [60, "o", "b"], [1, "o", "c"], [30, "x", "0"]);
  if (!film) throw new Error("it can be read");
  const pace = paceOf(film, 2);
  expect(pace.length).toBe(1 + 2 + 1 + 2);
  expect(pace.recorded(1)).toBe(1);
  expect(pace.recorded(2)).toBe(31);
  expect(pace.recorded(3)).toBe(61);
  for (const seconds of [0, 0.5, 20, 61, 61.5, 80, 92]) {
    expect(pace.recorded(pace.played(seconds))).toBeCloseTo(seconds, 6);
  }
  expect(paceOf(film, undefined).length).toBe(92);
});

test("the same recording is known when a project writes it anew", () => {
  const recording = () => ({
    columns: 80,
    rows: 24,
    events: [[0, "a"] as const, [1, { columns: 90, rows: 24 }] as const],
  });
  expect(isSameRecording(recording(), recording())).toBe(true);
  expect(isSameRecording(recording(), { ...recording(), events: [[0, "a"]] })).toBe(false);
  expect(isSameRecording(recording(), { ...recording(), rows: 25 })).toBe(false);
  expect(isSameRecording("a", "b")).toBe(false);
});

test("hours are written where there are any", () => {
  expect(clock(65.9, 70)).toBe("1:05");
  expect(clock(65, 3600)).toBe("0:01:05");
  expect(clock(7449, 8000)).toBe("2:04:09");
});
