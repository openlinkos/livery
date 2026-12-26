import { fromAbsolute } from "@internationalized/date";
import { expect, test } from "vitest";
import { readRange } from "../dist/dates/ranges.js";

const now = fromAbsolute(Date.parse("2026-03-01T08:00:00Z"), "UTC");

test.each([
  ["a length until now", "PT1H", "2026-03-01T07:00:00Z", "2026-03-01T08:00:00Z"],
  [
    "two moments",
    "2026-02-01T00:00:00Z/2026-02-02T12:00:00Z",
    "2026-02-01T00:00:00Z",
    "2026-02-02T12:00:00Z",
  ],
  [
    "two days, both of them whole",
    "2026-02-01/2026-02-02",
    "2026-02-01T00:00:00Z",
    "2026-02-03T00:00:00Z",
  ],
  [
    "a moment and a length",
    "2026-02-01T00:00:00Z/PT1H",
    "2026-02-01T00:00:00Z",
    "2026-02-01T01:00:00Z",
  ],
  [
    "a length and its end",
    "P1D/2026-02-01T12:00:00Z",
    "2026-01-31T12:00:00Z",
    "2026-02-01T12:00:00Z",
  ],
])("a stretch of time can be %s", (_, text, start, end) => {
  const range = readRange(text, "UTC", now);
  expect(range?.start.toDate()).toEqual(new Date(start));
  expect(range?.end.toDate()).toEqual(new Date(end));
});

test.each(["PT0S", "PT1H/PT1H", "2026-02-02T00:00:00Z/2026-02-01T00:00:00Z", "/", "PT1H/"])(
  "%s is no stretch of time",
  (text) => expect(readRange(text, "UTC", now)).toBeNull(),
);
