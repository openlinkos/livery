import { describe, expect, it } from "vitest";
import { loans } from "../../src/data/loans";
import { objects } from "../../src/data/objects";
import { settings, today } from "../../src/data/settings";
import {
  checkDraft,
  checkSettings,
  type Draft,
  emptyDraft,
  isEmail,
  loanFrom,
  nextId,
} from "../../src/logic/draft";

const known = { loans, objects, settings, today };
const good: Draft = {
  ...emptyDraft(settings, ["1951-19"]),
  title: "Ships in Bottles",
  borrowerId: "dunmarsh",
  email: "owen@ropewalk.example",
  from: "2026-11-16",
  to: "2027-02-14",
  value: 3000,
};
const check = (change: Partial<Draft> = {}) => checkDraft({ ...good, ...change }, known);

describe("a new loan", () => {
  it("has nothing to say about a good one", () => {
    expect(check()).toEqual({});
  });
  it("names every field that is missing", () => {
    expect(Object.keys(checkDraft(emptyDraft(settings), known)).sort()).toEqual(
      ["borrowerId", "email", "from", "objectIds", "title", "to", "value"].sort(),
    );
  });
  it("wants an address with a name and a place", () => {
    expect(["a@b.example", " a@b.example "].every(isEmail)).toBe(true);
    expect(["", "a", "a@b", "a b@c.de", "@c.de"].some(isEmail)).toBe(false);
  });
  it("wants the notice of the settings, and the days in their order", () => {
    expect(check({ from: "2026-11-10" }).from).toBe(
      "Choose 11 Nov 2026 or later. A loan needs 28 days of notice.",
    );
    expect(check({ from: "2026-11-11" }).from).toBeUndefined();
    expect(check({ to: "2026-11-16" }).to).toBe("Choose a day after 16 Nov 2026.");
    expect(check({ to: "2027-11-17" }).to).toContain("Choose 16 Nov 2027 or earlier");
  });
  it("wants objects that are free in the whole period", () => {
    expect(check({ objectIds: [] }).objectIds).toBe("Choose at least one object.");
    expect(check({ objectIds: ["1951-19", "1931-05"], value: 90000 }).objectIds).toBe(
      "Take out what is not free: Bell of the brig Perseverance.",
    );
    expect(
      check({ objectIds: ["1951-19", "1931-05"], value: 90000, to: "2027-01-24" }).objectIds,
    ).toBeUndefined();
  });
  it("wants the objects insured for what they are worth", () => {
    expect(check({ value: 2399 }).value).toBe("Enter €2,400 or more, the value of the objects.");
    expect(check({ value: 0 }).value).toBe("Enter the sum that the borrower insures.");
  });
  it("wants limits in their order", () => {
    expect(check({ dampFrom: 55, dampTo: 55 })).toEqual({ dampTo: "Enter more than 55 %." });
    expect(check({ warmTo: 45 })).toEqual({ warmTo: "Enter 5 to 30 °C." });
    expect(check({ warmFrom: null })).toEqual({ warmFrom: "Enter 5 to 30 °C." });
  });
  it("becomes a request with the next number", () => {
    const id = nextId(loans, today);
    expect(id).toBe("2026-050");
    expect(loanFrom(good, id, today, { id: "ines", name: "Ines Halvard" })).toMatchObject({
      id,
      stage: "requested",
      requestedOn: today,
      staffId: "ines",
      climate: { dampFrom: 45, dampTo: 55, warmFrom: 18, warmTo: 21 },
    });
  });
});

describe("the settings", () => {
  it("are good as they are, and are checked like a loan", () => {
    expect(checkSettings(settings)).toEqual({});
    expect(checkSettings({ ...settings, notice: null }).notice).toBe("Enter 0 to 365 days.");
    expect(checkSettings({ ...settings, dampFrom: 60 }).dampTo).toBe("Enter more than 60 %.");
  });
});
