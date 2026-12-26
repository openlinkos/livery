import { expect, test } from "vitest";
import { untilMidnight, writeDay, writeRelative } from "../../dist/dates/relative.js";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;
const now = Date.parse("2026-03-03T00:30:00Z");
const write = (distance: number, isDay = false, zone = "UTC", locale = "en") =>
  writeRelative(now + distance, now, isDay, locale, zone);

test("seconds go in tens, and what is about now is now", () => {
  const texts = [0, -9, 9, -10, -59, 45].map((amount) => write(amount * second).text);
  expect(texts).toEqual(["now", "now", "now", "10 seconds ago", "50 seconds ago", "in 40 seconds"]);
});

test("minutes and hours are full ones", () => {
  const texts = [-1, -59.9, -60, 60, -23.9 * 60].map((amount) => write(amount * minute).text);
  expect(texts).toEqual([
    "1 minute ago",
    "59 minutes ago",
    "1 hour ago",
    "in 1 hour",
    "23 hours ago",
  ]);
});

test("days are those of the calendar", () => {
  // 25 hours ago it was not yesterday, but the day before.
  expect(write(-25 * hour).text).toBe("2 days ago");
  expect(write(-25 * hour, false, "Asia/Shanghai").text).toBe("yesterday");
  expect(write(6 * day).text).toBe("in 6 days");
});

test("a week away it is the day, with the year when that is another one", () => {
  expect(write(-7 * day).text).toBe("Feb 24");
  expect(write(-90 * day).text).toBe("Dec 3, 2025");
});

test("a day is never some hours ago", () => {
  const midnight = -30 * minute;
  expect(write(midnight, true).text).toBe("today");
  expect(write(midnight - day, true).text).toBe("yesterday");
  expect(write(midnight, true, "UTC", "zh-CN").text).toBe("今天");
});

test("it says when the text will be another one", () => {
  for (const distance of [-3, 3, -34, 34, -90, 90, -5000, 5000, -30 * 3600, 30 * 3600, 90 * 3600]) {
    const instant = now + distance * second;
    const { text, until } = write(distance * second);
    const at = (moment: number) => writeRelative(instant, moment, false, "en", "UTC").text;
    expect(at(now + until - 2), `just before, ${distance}`).toBe(text);
    // A moment within ten seconds is now, before and after.
    if (Math.abs(distance) > 3) expect(at(now + until), `then, ${distance}`).not.toBe(text);
  }
});

test("a day that has 25 hours ends at its midnight", () => {
  const start = Date.parse("2026-10-24T22:00:00Z");
  const { until } = writeRelative(start, start, true, "en", "Europe/Berlin");
  expect(until).toBe(25 * hour);
});

test("a day is named by how far it is, and by its date from two days on", () => {
  const named = (distance: number, locale = "en", zone = "UTC") =>
    writeDay(now + distance, now, locale, zone);
  expect([0, -1, 1].map((days) => named(days * day))).toEqual(["Today", "Yesterday", "Tomorrow"]);
  expect(named(-2 * day)).toBe("Sun, Mar 1");
  expect(named(-90 * day)).toBe("Wed, Dec 3, 2025");
  // Half past midnight here is still the evening before in New York.
  expect(named(-2 * hour, "en", "America/New_York")).toBe("Today");
  expect(named(-1 * day, "zh-CN")).toBe("昨天");
  expect(untilMidnight(now, "UTC")).toBe(23.5 * hour);
});
