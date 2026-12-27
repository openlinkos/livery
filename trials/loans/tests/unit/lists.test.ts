import { describe, expect, it } from "vitest";
import { loans } from "../../src/data/loans";
import { objects } from "../../src/data/objects";
import { borrowers, staff } from "../../src/data/people";
import { settings, today } from "../../src/data/settings";
import { listLoans, listObjects, loanFilters, objectFilters, sortOf } from "../../src/logic/lists";
import { journeys, needs, weeksOf } from "../../src/logic/overview";

const known = { today, borrowers, staff };
const listed = (query: string) => listLoans(loans, loanFilters(new URLSearchParams(query)), known);

describe("the list of loans", () => {
  it("leaves cancelled loans out until they are asked for", () => {
    expect(listed("").rows).toHaveLength(23);
    expect(listed("cancelled=yes").rows).toHaveLength(24);
  });
  it("counts what the other filters leave, whatever state is chosen", () => {
    const all = listed("staff=tobias");
    const late = listed("staff=tobias&state=late");
    expect(late.counts).toEqual(all.counts);
    expect(late.rows.map((loan) => loan.id)).toEqual(["2026-018"]);
  });
  it("finds words in any order, without their accents", () => {
    expect(listed("q=cabotage women").rows.map((loan) => loan.id)).toEqual(["2026-031"]);
    expect(listed("q=musee").rows).toHaveLength(1);
    expect(listed("q=submarine").rows).toHaveLength(0);
  });
  it("takes no nonsense from an address", () => {
    expect(loanFilters(new URLSearchParams("state=sunk")).state).toBeNull();
    expect(sortOf(new URLSearchParams("sort=-colour"), ["ends"])).toBeNull();
    expect(sortOf(new URLSearchParams("sort=-ends"), ["ends"])).toEqual({
      key: "ends",
      down: true,
    });
  });
});

describe("the list of objects", () => {
  it("counts every object once", () => {
    const { rows, counts } = listObjects(
      objects,
      loans,
      objectFilters(new URLSearchParams(), []),
      today,
    );
    expect(rows).toHaveLength(40);
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(40);
    expect(rows[0]?.state).toBe("late");
  });
});

describe("the overview", () => {
  it("names what is wrong, then what goes wrong, then what waits", () => {
    const found = needs(loans, today, settings);
    expect(found.slice(0, 5).map((need) => [need.loan.id, need.what])).toEqual([
      ["2026-018", "10 days late"],
      ["2026-022", "5 days late"],
      ["2026-029", "Humidity 63 % since the morning"],
      ["2026-043", "Begins in 5 days and is not packed"],
      ["2026-046", "Waits for an answer for 16 days"],
    ]);
  });
  it("follows the settings", () => {
    const patient = needs(loans, today, { ...settings, answer: 30, remind: false });
    expect(patient.filter((need) => need.tone)).toHaveLength(4);
    expect(patient.some((need) => need.what.startsWith("Ends"))).toBe(false);
  });
  it("counts what is away in the present week as the lists do", () => {
    const now = weeksOf(loans, today).at(-1);
    const { counts } = listObjects(objects, loans, objectFilters(new URLSearchParams(), []), today);
    expect(now?.atBorrowers).toBe(counts.away + counts.late);
    expect(now?.underWay).toBe(counts["under-way"]);
  });
  it("lists the journeys of the next days in their order", () => {
    const days = journeys(loans, today, 14).map((journey) => journey.day);
    expect(days).toEqual([...days].sort());
    expect(days).toHaveLength(6);
  });
});
