import { addDays, type Day, daysBetween, lastWeeks } from "./days";
import { isAway, stateOf, weeksShown } from "./loans";
import type { Loan, Settings } from "./types";
import { days, fromToday, many, shortDay } from "./words";

export interface Need {
  loan: Loan;
  what: string;
  tone?: "danger" | "warning";
  day: Day;
}

/** What needs somebody today: what is wrong, then what goes wrong soon, then what waits. */
export function needs(loans: Loan[], today: Day, settings: Settings): Need[] {
  const found: (Need & { rank: number })[] = [];
  for (const loan of loans) {
    const state = stateOf(loan, today);
    const alarm = loan.alarms.findLast((one) => daysBetween(one.day, today) <= 7);
    if (state === "late")
      found.push({
        loan,
        rank: 0,
        tone: "danger",
        day: loan.to,
        what: `${days(daysBetween(loan.to, today))} late`,
      });
    if (alarm && isAway(loan))
      found.push({ loan, rank: 1, tone: "warning", day: alarm.day, what: alarm.words });
    if (state === "approved" && daysBetween(today, loan.from) <= 7)
      found.push({
        loan,
        rank: 2,
        tone: "warning",
        day: loan.from,
        what: `Begins ${fromToday(loan.from, today)} and is not packed`,
      });
    if (state === "requested") {
      const waits = daysBetween(loan.requestedOn, today);
      const over = waits > settings.answer;
      found.push({
        loan,
        rank: over ? 3 : 5,
        tone: over ? "warning" : undefined,
        day: loan.requestedOn,
        what: `Waits for an answer for ${days(waits)}`,
      });
    }
    if (
      state === "on-display" &&
      settings.remind &&
      daysBetween(today, loan.to) <= settings.remindBefore
    )
      found.push({ loan, rank: 4, day: loan.to, what: `Ends ${fromToday(loan.to, today)}` });
  }
  return found
    .sort((one, other) => one.rank - other.rank || one.day.localeCompare(other.day))
    .map(({ rank: _, ...need }) => need);
}

export interface Week {
  monday: Day;
  /** Objects at a borrower, and objects on a journey. */
  atBorrowers: number;
  underWay: number;
  loansOut: number;
  /** In euros. */
  value: number;
  requests: number;
}

/** How much was away in each of the last weeks. A loan counts in every week that it touches. */
export function weeksOf(loans: Loan[], today: Day): Week[] {
  return lastWeeks(today, weeksShown).map((monday) => {
    const sunday = addDays(monday, 6);
    const end = sunday < today ? sunday : today;
    const out = loans.filter(
      (loan) => loan.left && loan.left <= end && (!loan.returnedOn || loan.returnedOn >= end),
    );
    const count = (part: Loan[]) => part.reduce((sum, loan) => sum + loan.objectIds.length, 0);
    const arrived = out.filter((loan) => loan.arrived && loan.arrived <= end);
    return {
      monday,
      atBorrowers: count(arrived),
      underWay: count(out) - count(arrived),
      loansOut: out.length,
      value: out.reduce((sum, loan) => sum + loan.value, 0),
      requests: loans.filter((loan) => loan.requestedOn >= monday && loan.requestedOn <= end)
        .length,
    };
  });
}

export interface Journey {
  loan: Loan;
  day: Day;
  what: string;
}

/** What leaves and what comes back in the next days. */
export function journeys(loans: Loan[], today: Day, within: number): Journey[] {
  const until = addDays(today, within);
  return loans
    .flatMap((loan): Journey[] => {
      const count = many(loan.objectIds.length, "object");
      if ((loan.stage === "packed" || loan.stage === "approved") && loan.from <= until)
        return [
          { loan, day: loan.from, what: `${count} out, begins ${shortDay(loan.from, today)}` },
        ];
      if (loan.stage === "under-way")
        return [
          {
            loan,
            day: loan.from,
            what: `${count} on the way, begins ${shortDay(loan.from, today)}`,
          },
        ];
      if (loan.stage === "on-display" && loan.to >= today && loan.to <= until)
        return [{ loan, day: loan.to, what: `${count} back, ends ${shortDay(loan.to, today)}` }];
      return [];
    })
    .sort((one, other) => one.day.localeCompare(other.day));
}
