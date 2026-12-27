import { describe, expect, it } from "vitest";
import { loans } from "../../src/data/loans";
import { objects } from "../../src/data/objects";
import { borrowers, staff } from "../../src/data/people";
import { today } from "../../src/data/settings";
import { inTheWay, isOpen, keptBy } from "../../src/logic/loans";

describe("the data", () => {
  it("has the size that was asked for", () => {
    expect([loans.length, objects.length, borrowers.length, staff.length]).toEqual([24, 40, 12, 6]);
  });
  it("names only borrowers, objects and people that exist", () => {
    for (const loan of loans) {
      expect(
        borrowers.some((one) => one.id === loan.borrowerId),
        loan.id,
      ).toBe(true);
      expect(
        staff.some((one) => one.id === loan.staffId),
        loan.id,
      ).toBe(true);
      expect(
        loan.objectIds.every((id) => objects.some((one) => one.id === id)),
        loan.id,
      ).toBe(true);
    }
  });
  it("has every number once", () => {
    for (const ids of [loans.map((one) => one.id), objects.map((one) => one.id)])
      expect(new Set(ids).size).toBe(ids.length);
  });
  it("lends no object twice at the same time", () => {
    for (const loan of loans.filter(isOpen))
      for (const id of loan.objectIds) {
        const others = loans.filter((one) => one.id !== loan.id);
        const kept = keptBy(loan, today);
        expect(
          kept && inTheWay(id, kept.from, kept.to, others, today)?.id,
          `${id} in ${loan.id}`,
        ).toBeUndefined();
      }
  });
  it("tells what happened in the order in which it happened, and nothing of tomorrow", () => {
    for (const loan of loans) {
      const days = loan.events.map((event) => event.day);
      expect(days).toEqual([...days].sort());
      expect(
        days.every((day) => day <= today),
        loan.id,
      ).toBe(true);
    }
  });
});
