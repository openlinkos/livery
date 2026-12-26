import { expect, test } from "vitest";
import { isWithin, readDay, readMoment, writeValue, writeZone } from "../../dist/dates/values.js";

const zones = ["UTC", "Asia/Shanghai", "Europe/Berlin", "America/Los_Angeles", "Asia/Kolkata"];

test.each(zones)("a moment in %s is read and written without a loss", (zone) => {
  // The years that are there while somebody types 2026.
  for (const year of ["0002", "0020", "0202", "2026"]) {
    const start = readMoment(`${year}-03-01T08:00:00Z`, zone);
    const written = writeValue(start);
    expect(readMoment(written, zone)?.toString().slice(0, 16)).toBe(start?.toString().slice(0, 16));
  }
  expect(writeValue(readMoment("2026-03-01T08:00:00Z", zone))).toBe("2026-03-01T08:00:00Z");
});

test.each(zones)("a day is the same day in %s", (zone) => {
  for (const day of ["0002-03-01", "0202-03-01", "2026-03-01", "2026-10-25"]) {
    expect(writeValue(readDay(day, zone))).toBe(day);
  }
});

test("a day of a moment is the one that it has in the zone", () => {
  expect(readDay("2026-03-01T20:00:00Z", "Asia/Shanghai")?.toString()).toBe("2026-03-02");
  expect(readDay("2026-03-01T04:00:00Z", "America/Los_Angeles")?.toString()).toBe("2026-02-28");
});

test("a moment loses what cannot be entered, seconds and parts of them", () => {
  expect(writeValue(readMoment("2026-03-01T08:00:42.123Z", "UTC"))).toBe("2026-03-01T08:00:00Z");
});

test("a text that is no date is no value", () => {
  for (const text of ["", "soon", "2026-13-01", "2026-02-30", null, undefined]) {
    expect(readDay(text, "UTC"), String(text)).toBeNull();
  }
  expect(readMoment("soon", "UTC")).toBeNull();
});

test("limits belong to what is accepted", () => {
  const [first, day, last] = ["2026-03-01", "2026-03-05", "2026-03-10"].map((text) =>
    readDay(text, "UTC"),
  );
  if (!first || !day || !last) throw new Error("a day could not be read");
  for (const accepted of [first, day, last]) expect(isWithin(accepted, first, last)).toBe(true);
  expect(isWithin(first, day, null)).toBe(false);
  expect(isWithin(last, null, day)).toBe(false);
  expect(isWithin(last, null, null)).toBe(true);
});

test("a zone has its name of that moment", () => {
  const zone = "America/Los_Angeles";
  expect(writeZone(Date.parse("2026-01-01T00:00:00Z"), "en", zone)).toBe("PST");
  expect(writeZone(Date.parse("2026-07-01T00:00:00Z"), "en", zone)).toBe("PDT");
});
