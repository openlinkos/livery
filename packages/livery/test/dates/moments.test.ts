import { describe, expect, test } from "vitest";
import {
  instantOf,
  readIntervals,
  shift,
  timeTicks,
  usualDistance,
  writeInstant,
  writeInterval,
} from "../../dist/dates/moments.js";

const at = Date.parse;
const labels = (start: string, end: string, most: number, zone: string, locale = "en-GB") =>
  timeTicks(at(start), at(end), most, locale, zone).map(({ label }) => label);

test("a day without a time begins at midnight where the reader is", () => {
  expect(instantOf("2026-03-01", "Asia/Shanghai")).toBe(at("2026-02-28T16:00:00Z"));
  expect(instantOf("2026-03-01T08:00:00Z", "Asia/Shanghai")).toBe(at("2026-03-01T08:00:00Z"));
  expect(instantOf("2026-02-31", "UTC")).toBeNaN();
  expect(instantOf("yesterday", "UTC")).toBeNaN();
});

describe("ticks", () => {
  test("stand at round moments of the time zone, and name a new day", () => {
    const [start, end] = ["2026-03-01T05:10:00Z", "2026-03-02T05:10:00Z"] as const;
    expect(labels(start, end, 4, "Asia/Shanghai")).toEqual(["18:00", "2 Mar", "06:00", "12:00"]);
    // Half an hour beside the others.
    const [first] = timeTicks(at(start), at(end), 8, "en", "Asia/Kolkata");
    expect(new Date(first?.instant ?? 0).toISOString()).toBe("2026-03-01T06:30:00.000Z");
  });

  test("stay at round hours when the clock is put forward or back", () => {
    expect(labels("2026-03-28T23:00:00Z", "2026-03-29T10:00:00Z", 6, "Europe/Berlin")).toEqual([
      "29 Mar",
      // There was no 02:00 on this day.
      "04:00",
      "06:00",
      "08:00",
      "10:00",
      "12:00",
    ]);
    const back = labels("2026-10-24T22:00:00Z", "2026-10-25T11:00:00Z", 5, "Europe/Berlin");
    expect(back).toEqual(["25 Oct", "03:00", "06:00", "09:00", "12:00"]);
  });

  test("go from seconds to years", () => {
    expect(labels("2026-03-01T12:00:03Z", "2026-03-01T12:00:20Z", 5, "UTC")).toEqual([
      "12:00:05",
      "12:00:10",
      "12:00:15",
      "12:00:20",
    ]);
    // Mondays.
    expect(labels("2026-03-01T00:00:00Z", "2026-03-24T00:00:00Z", 5, "UTC")).toEqual([
      "2 Mar",
      "9 Mar",
      "16 Mar",
      "23 Mar",
    ]);
    expect(labels("2025-11-15T00:00:00Z", "2026-04-02T00:00:00Z", 6, "UTC")).toEqual([
      "Dec",
      "2026",
      "Feb",
      "Mar",
      "Apr",
    ]);
    expect(labels("2019-06-01T00:00:00Z", "2026-04-02T00:00:00Z", 4, "UTC")).toEqual([
      "2020",
      "2022",
      "2024",
      "2026",
    ]);
  });

  test("are never more than asked for, and none where there is no time", () => {
    const start = at("2026-01-31T10:20:30Z");
    for (const length of [1, 50, 3000, 86_400, 40 * 86_400, 4000 * 86_400]) {
      for (const most of [1, 3, 7]) {
        const found = timeTicks(start, start + length * 1000, most, "en", "America/New_York");
        expect(found.length, `${length} s, ${most}`).toBeLessThanOrEqual(most + 1);
      }
    }
    expect(timeTicks(start, start, 5, "en", "UTC")).toEqual([]);
  });
});

test("a moment has seconds only where they matter", () => {
  const instant = at("2026-03-01T09:12:31Z");
  const write = (distance: number) => writeInstant(instant, "en-GB", "UTC", { distance });
  expect(write(60_000)).toBe("1 Mar 2026, 09:12");
  expect(write(10_000)).toBe("1 Mar 2026, 09:12:31");
  const day = { distance: 86_400_000 };
  expect(writeInstant(at("2026-03-01T00:00:00Z"), "en-GB", "UTC", day)).toBe("Sun, 1 Mar 2026");
});

test("an interval that is a day, a month or a year is called that", () => {
  // Which spaces stand around the dash differs between versions of the language data.
  const write = (start: string, end: string, zone = "UTC") =>
    writeInterval(at(start), at(end), "en-GB", zone).replaceAll(/\s*–\s*/g, "–");
  expect(write("2026-03-01T12:00:00Z", "2026-03-01T13:00:00Z")).toBe("1 Mar 2026, 12:00–13:00");
  expect(write("2026-03-01T00:00:00Z", "2026-03-02T00:00:00Z")).toBe("Sun, 1 Mar 2026");
  expect(write("2026-03-02T00:00:00Z", "2026-03-09T00:00:00Z")).toBe("2–8 Mar 2026");
  expect(write("2026-03-01T00:00:00Z", "2026-04-01T00:00:00Z")).toBe("March 2026");
  expect(write("2026-01-01T00:00:00Z", "2027-01-01T00:00:00Z")).toBe("2026");
  // A day of 23 hours is still a day.
  expect(write("2026-03-28T23:00:00Z", "2026-03-29T22:00:00Z", "Europe/Berlin")).toBe(
    "Sun, 29 Mar 2026",
  );
});

test("the usual distance does not mind what is missing", () => {
  expect(usualDistance([0, 60, 120, 180, 900, 960])).toBe(60);
  expect(usualDistance([5])).toBeUndefined();
});

test("an interval ends with its day or its month, however long that is", () => {
  const day = 86_400_000;
  const end = (start: string, distance: number, zone: string) =>
    new Date(shift(at(start), distance, 1, zone)).toISOString();
  expect(end("2026-03-28T23:00:00Z", day, "Europe/Berlin")).toBe("2026-03-29T22:00:00.000Z");
  expect(end("2026-02-01T00:00:00Z", 31 * day, "UTC")).toBe("2026-03-01T00:00:00.000Z");
  expect(end("2026-02-01T00:00:00Z", day / 24, "UTC")).toBe("2026-02-01T01:00:00.000Z");
});

test("intervals are counted back on the calendar", () => {
  const day = 86_400_000;
  const back = (start: string, distance: number, times: number, zone: string) =>
    new Date(shift(at(start), distance, -times, zone)).toISOString();
  expect(back("2026-03-30T22:00:00Z", day, 3, "Europe/Berlin")).toBe("2026-03-27T23:00:00.000Z");
  expect(back("2026-03-01T00:00:00Z", 31 * day, 2, "UTC")).toBe("2026-01-01T00:00:00.000Z");
  expect(back("2026-03-01T03:00:00Z", day / 24, 5, "UTC")).toBe("2026-02-28T22:00:00.000Z");
});

test("a single day is a day long, and a single moment has no length", () => {
  expect(readIntervals(["2026-03-01"], "UTC").distance).toBe(86_400_000);
  expect(readIntervals(["2026-03-01T10:00:00Z"], "UTC").distance).toBe(0);
  expect(readIntervals([undefined, "soon"], "UTC").starts).toEqual([Number.NaN, Number.NaN]);
});
