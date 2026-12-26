import { now, parseZonedDateTime } from "@internationalized/date";
import { expect, test } from "vitest";
import {
  fromLastMinute,
  readLength,
  readRange,
  toLastMinute,
  writeLength,
  writeRange,
} from "../../dist/dates/ranges.js";
import { readEnd, readLast } from "../../dist/dates/values.js";
import { resolveTimeRange } from "../../dist/index.js";

const zone = "Europe/Berlin";
const at = parseZonedDateTime("2026-03-30T12:00[Europe/Berlin]");
const written = (text: string) => {
  const range = readRange(text, zone, at);
  return range && [range.start.toAbsoluteString(), range.end.toAbsoluteString()];
};

test("a length is the time until now", () => {
  expect(written("PT24H")).toEqual(["2026-03-29T10:00:00.000Z", "2026-03-30T10:00:00.000Z"]);
  // The clocks were changed on the 29th. A day goes back to the same time on the clock.
  expect(written("P2D")).toEqual(["2026-03-28T11:00:00.000Z", "2026-03-30T10:00:00.000Z"]);
  expect(written("P1M")).toEqual(["2026-02-28T11:00:00.000Z", "2026-03-30T10:00:00.000Z"]);
});

test("two moments are two moments, and days are whole days", () => {
  expect(written("2026-03-01T08:00:00Z/2026-03-01T09:00:00+01:00")).toBeNull();
  expect(written("2026-03-01T08:00:00Z/2026-03-01T10:00:00+01:00")).toEqual([
    "2026-03-01T08:00:00.000Z",
    "2026-03-01T09:00:00.000Z",
  ]);
  expect(written("2026-03-01/2026-03-02")).toEqual([
    "2026-02-28T23:00:00.000Z",
    "2026-03-02T23:00:00.000Z",
  ]);
});

test("what cannot be read is no range", () => {
  const texts = ["", "yesterday", "P", "PT", "PT0S", "-PT1H", "PT1.5H", "2026-03-01", "/", "a/b"];
  for (const text of [...texts, "2026-03-01/2026-03-02/2026-03-03"]) {
    expect(readRange(text, zone, at), text).toBeNull();
  }
  expect(readRange(null, zone, at)).toBeNull();
});

test("a length is written as the language counts", () => {
  const write = (text: string, locale: string) => {
    const length = readLength(text);
    if (!length) throw new Error(`${text} is no length`);
    return writeLength(length, locale);
  };
  expect(write("PT1H", "en")).toBe("1 hour");
  expect(write("PT24H", "en")).toBe("24 hours");
  expect(write("P1DT12H", "en")).toBe("1 day, 12 hours");
  expect(write("P7D", "zh-CN")).toBe("7天");
});

test("a range is written with its days, or with its times", () => {
  const write = (text: string, locale = "en") => {
    const range = readRange(text, zone, at);
    if (!range) throw new Error(`${text} is no range`);
    return writeRange(range, locale, zone).replaceAll(/\s/g, " ");
  };
  expect(write("2026-03-03/2026-03-05")).toBe("Mar 3 – 5, 2026");
  expect(write("2026-03-01/2026-03-31")).toBe("March 2026");
  expect(write("2026-03-03T08:00:00Z/2026-03-03T16:30:00Z")).toBe("Mar 3, 2026, 9:00 AM – 5:30 PM");
});

test("the last minute of a day stands for its end", () => {
  const [last, midnight] = ["2026-03-05T23:59", "2026-03-06T00:00"].map((text) =>
    parseZonedDateTime(`${text}[Europe/Berlin]`),
  );
  if (!last || !midnight) throw new Error("a moment could not be read");
  expect(toLastMinute(midnight).toString()).toBe(last.toString());
  expect(fromLastMinute(last).toString()).toBe(midnight.toString());
  for (const other of [at, at.set({ minute: 59 })]) {
    expect(toLastMinute(other)).toBe(other);
    expect(fromLastMinute(other)).toBe(other);
  }
});

test("a day as a limit is accepted to its end", () => {
  expect(readEnd("2026-03-20", zone)?.toString()).toContain("2026-03-21T00:00:00+01:00");
  expect(readLast("2026-03-20", zone)?.toString()).toContain("2026-03-20T23:59:59.999+01:00");
  const moment = "2026-03-20T12:00:00Z";
  expect(readLast(moment, zone)?.toAbsoluteString()).toBe("2026-03-20T12:00:00.000Z");
});

test("resolveTimeRange gives moments as texts, up to now or to a moment", () => {
  expect(resolveTimeRange("PT1H", { now: "2026-03-01T08:00:00Z" })).toEqual({
    start: "2026-03-01T07:00:00.000Z",
    end: "2026-03-01T08:00:00.000Z",
  });
  const until = Date.parse(resolveTimeRange("PT1H")?.end ?? "");
  expect(Math.abs(until - now("UTC").toDate().getTime())).toBeLessThan(1000);
  for (const value of [null, "", "soon"]) expect(resolveTimeRange(value)).toBeUndefined();
  expect(resolveTimeRange("PT1H", { now: "soon" })).toBeUndefined();
});
