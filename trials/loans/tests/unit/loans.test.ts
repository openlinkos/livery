import { describe, expect, it } from "vitest";
import { loans } from "../../src/data/loans";
import { objects } from "../../src/data/objects";
import { today } from "../../src/data/settings";
import {
  beatsInWords,
  byUrgency,
  canCancel,
  daysLate,
  handOver,
  loanBeats,
  nextStep,
  objectBeats,
  stateOf,
  take,
  whereIs,
  whyNotFree,
} from "../../src/logic/loans";
import type { CollectionObject, Loan } from "../../src/logic/types";

const loan = (id: string): Loan => {
  const found = loans.find((one) => one.id === id);
  if (!found) throw new Error(id);
  return found;
};
const object = (id: string): CollectionObject => {
  const found = objects.find((one) => one.id === id);
  if (!found) throw new Error(id);
  return found;
};

describe("the state of a loan", () => {
  it("is late from the day after its last day until the objects are back", () => {
    const signals = loan("2026-033");
    expect(stateOf(signals, signals.to)).toBe("on-display");
    expect(stateOf(signals, "2026-12-21")).toBe("late");
    expect(daysLate(signals, "2026-12-23")).toBe(3);
    expect(stateOf({ ...signals, stage: "returned" }, "2026-12-21")).toBe("returned");
  });
  it("puts what is wrong first and what is over last", () => {
    const order = [...loans].sort(byUrgency(today)).map((one) => stateOf(one, today));
    expect(order.slice(0, 3)).toEqual(["late", "late", "requested"]);
    expect(order.slice(-2)).toEqual(["returned", "cancelled"]);
    expect([...loans].sort(byUrgency(today))[0]?.id).toBe("2026-018");
  });
});

describe("the course of a loan", () => {
  it("goes from a request to the return, one step at a time", () => {
    let now = loan("2026-049");
    const stages = [now.stage];
    for (let step = nextStep(now); step; step = nextStep(now)) {
      now = take(now, step, today, "Ines Halvard");
      stages.push(now.stage);
    }
    expect(stages).toEqual([
      "requested",
      "approved",
      "packed",
      "under-way",
      "on-display",
      "returned",
    ]);
    expect(now.events.map((event) => event.what)).toEqual([
      "Requested",
      "Approved",
      "Packed",
      "Left the museum",
      "Arrived",
      "Returned",
    ]);
    expect(now).toMatchObject({ approvedOn: today, left: today, returnedOn: today });
  });
  it("leaves a loan alone when the step does not follow", () => {
    expect(take(loan("2026-049"), "return", today, "Ines Halvard")).toBe(loan("2026-049"));
    expect(take(loan("2026-018"), "cancel", today, "Ines Halvard")).toBe(loan("2026-018"));
  });
  it("can be cancelled as long as nothing has left", () => {
    expect(canCancel(loan("2026-041"))).toBe(true);
    expect(canCancel(loan("2026-036"))).toBe(false);
    expect(take(loan("2026-041"), "cancel", today, "Ines Halvard").stage).toBe("cancelled");
  });
  it("writes down how late a return was", () => {
    const back = take(loan("2026-018"), "return", today, "Ines Halvard");
    expect(back.events.at(-1)).toMatchObject({ what: "Returned", detail: "10 days late" });
  });
  it("is handed over once, and not to the one who has it", () => {
    const one = loan("2026-018");
    expect(handOver(one, "tobias", "Tobias Renn", today, "Ines Halvard")).toBe(one);
    expect(handOver(one, "maud", "Maud Okafor", today, "Ines Halvard").staffId).toBe("maud");
  });
});

describe("where an object is", () => {
  it("follows from its loans", () => {
    expect(whereIs(object("1908-14"), loans, today).state).toBe("late");
    expect(whereIs(object("1978-22"), loans, today).state).toBe("packed");
    expect(whereIs(object("1896-02"), loans, today).state).toBe("under-way");
    expect(whereIs(object("1919-08"), loans, today)).toMatchObject({
      state: "away",
      loan: { id: "2026-027" },
    });
    expect(whereIs(object("1899-01"), loans, today).state).toBe("treatment");
    expect(whereIs(object("1951-19"), loans, today).state).toBe("home");
  });
  it("is free outside its loans only, and never while it is late", () => {
    const why = (id: string, from: string, to: string) =>
      whyNotFree(object(id), from, to, loans, today);
    expect(why("1951-19", "2027-01-01", "2027-03-01")).toBeUndefined();
    expect(why("1919-08", "2027-01-17", "2027-03-01")).toBe(
      "Colour on the Quay, until 17 Jan 2027",
    );
    expect(why("1919-08", "2027-01-18", "2027-03-01")).toBeUndefined();
    expect(why("1908-14", "2028-01-01", "2028-03-01")).toBe("Not back from Salt and Sail");
    expect(why("1899-01", "2026-11-20", "2027-03-01")).toBe("In treatment until 20 Nov");
    expect(why("1899-01", "2026-11-21", "2027-03-01")).toBeUndefined();
    expect(why("1902-09", "2028-01-01", "2028-03-01")).toBe("Not lent");
  });
});

describe("the last weeks", () => {
  it("has one bar for each week, the present one last", () => {
    const beats = loanBeats(loan("2026-018"), today);
    expect(beats).toHaveLength(26);
    expect(beats.map((beat) => beat.tone)).toEqual([
      ...Array(6).fill("paused"),
      ...Array(18).fill("fine"),
      "wrong",
      "wrong",
    ]);
  });
  it("shows a day outside the limits, and what was before the request", () => {
    expect(loanBeats(loan("2026-029"), today).at(-1)).toMatchObject({
      tone: "partly",
      words: "Week of 12 Oct: Humidity 63 % since the morning",
    });
    expect(loanBeats(loan("2026-049"), today).filter((beat) => beat.tone === "none")).toHaveLength(
      25,
    );
  });
  it("tells for an object when it was lent, late and at home", () => {
    const beats = objectBeats(object("1908-14"), loans, today);
    expect(beatsInWords(beats, { fine: "in its place", away: "lent", wrong: "late" })).toBe(
      "Last 26 weeks: 6 in its place, 18 lent, 2 late",
    );
  });
});
