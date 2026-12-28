import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysBetween, lastWeeks, mondayOf } from "../../src/logic/days";
import { fromToday, shortDay } from "../../src/logic/words";

describe("days", () => {
  it("counts over the end of a month, a year and a change of the clock", () => {
    expect(addDays("2026-10-14", 28)).toBe("2026-11-11");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(2);
    expect(daysBetween("2026-10-14", "2026-10-04")).toBe(-10);
  });
  it("keeps to the last day of a shorter month", () => {
    expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
    expect(addMonths("2026-11-11", 12)).toBe("2027-11-11");
  });
  it("begins a week on Monday", () => {
    expect(mondayOf("2026-10-14")).toBe("2026-10-12");
    expect(mondayOf("2026-10-18")).toBe("2026-10-12");
    expect(mondayOf("2026-10-19")).toBe("2026-10-19");
  });
  it("puts the present week last", () => {
    const weeks = lastWeeks("2026-10-14", 26);
    expect(weeks).toHaveLength(26);
    expect(weeks[0]).toBe("2026-04-20");
    expect(weeks[25]).toBe("2026-10-12");
  });
  it("writes the year only when it is another one", () => {
    expect(shortDay("2026-10-04", "2026-10-14")).toBe("4 Oct");
    expect(shortDay("2027-02-14", "2026-10-14")).toBe("14 Feb 2027");
    expect(fromToday("2026-10-15", "2026-10-14")).toBe("tomorrow");
    expect(fromToday("2026-10-04", "2026-10-14")).toBe("10 days ago");
  });
});
