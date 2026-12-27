import type { Beat } from "../ledger/components/heartbeat";
import { addDays, type Day, daysBetween, lastWeeks } from "./days";
import type { CollectionObject, Loan, LoanEvent, LoanState, Report, Stage } from "./types";
import { days as daysInWords, shortDay } from "./words";

export const stateOf = (loan: Loan, today: Day): LoanState =>
  (loan.stage === "on-display" || loan.stage === "under-way") && loan.to < today
    ? "late"
    : loan.stage;

export const daysLate = (loan: Loan, today: Day) =>
  stateOf(loan, today) === "late" ? daysBetween(loan.to, today) : 0;

/** The objects are out of the house. */
export const isAway = (loan: Loan) => loan.stage === "under-way" || loan.stage === "on-display";
export const isOpen = (loan: Loan) => loan.stage !== "returned" && loan.stage !== "cancelled";

/** The states in the order in which somebody has to look at them. */
export const stateOrder: LoanState[] = [
  "late",
  "requested",
  "approved",
  "packed",
  "under-way",
  "on-display",
  "returned",
  "cancelled",
];

/** What is wrong first, then what comes soonest. What is over stands last, the newest first. */
export function byUrgency(today: Day) {
  return (one: Loan, other: Loan) => {
    const [left, right] = [stateOf(one, today), stateOf(other, today)];
    const step = stateOrder.indexOf(left) - stateOrder.indexOf(right);
    if (step) return step;
    if (left === "returned" || left === "cancelled") return other.to.localeCompare(one.to);
    if (left === "late" || left === "on-display") return one.to.localeCompare(other.to);
    return one.from.localeCompare(other.from);
  };
}

// ---- the course of a loan

export type Step = "approve" | "pack" | "depart" | "arrive" | "return" | "cancel";

const course: Record<Exclude<Step, "cancel">, { from: Stage; to: Stage }> = {
  approve: { from: "requested", to: "approved" },
  pack: { from: "approved", to: "packed" },
  depart: { from: "packed", to: "under-way" },
  arrive: { from: "under-way", to: "on-display" },
  return: { from: "on-display", to: "returned" },
};

/** The step that comes next, or nothing when the loan is over. */
export const nextStep = (loan: Loan): Exclude<Step, "cancel"> | undefined =>
  (Object.keys(course) as Exclude<Step, "cancel">[]).find(
    (step) => course[step].from === loan.stage,
  );

/** As long as nothing has left the house, a loan can be cancelled. */
export const canCancel = (loan: Loan) =>
  loan.stage === "requested" || loan.stage === "approved" || loan.stage === "packed";

const said: Record<Step, Pick<LoanEvent, "what" | "detail" | "tone">> = {
  approve: { what: "Approved", detail: "The agreement was sent", tone: "success" },
  pack: { what: "Packed", detail: "Condition written down before the lids were closed" },
  depart: { what: "Left the museum" },
  arrive: { what: "Arrived", tone: "success" },
  return: { what: "Returned", tone: "success" },
  cancel: { what: "Cancelled", detail: "The borrower was told", tone: "neutral" },
};

const withEvent = (loan: Loan, event: Omit<LoanEvent, "id">): Loan => ({
  ...loan,
  events: [...loan.events, { ...event, id: `${loan.id}-e${loan.events.length + 1}` }],
});

/** Takes a loan one step on. A step that does not follow leaves the loan as it is. */
export function take(loan: Loan, step: Step, day: Day, who: string): Loan {
  if (step === "cancel") {
    if (!canCancel(loan)) return loan;
    return withEvent({ ...loan, stage: "cancelled" }, { ...said.cancel, day, who });
  }
  const { from, to } = course[step];
  if (loan.stage !== from) return loan;
  const late = step === "return" ? daysLate(loan, day) : 0;
  const next: Loan = {
    ...loan,
    stage: to,
    ...(step === "approve" && { approvedOn: day }),
    ...(step === "pack" && { packedOn: day }),
    ...(step === "depart" && { left: day }),
    ...(step === "arrive" && { arrived: day }),
    ...(step === "return" && { returnedOn: day }),
  };
  return withEvent(next, {
    ...said[step],
    day,
    who,
    ...(late > 0 && { detail: `${daysInWords(late)} late` }),
  });
}

export function handOver(loan: Loan, staffId: string, name: string, day: Day, who: string): Loan {
  if (loan.staffId === staffId) return loan;
  return withEvent({ ...loan, staffId }, { what: "Handed over", detail: `To ${name}`, day, who });
}

export function withReport(loan: Loan, report: Omit<Report, "id">): Loan {
  return {
    ...loan,
    reports: [...loan.reports, { ...report, id: `${loan.id}-${loan.reports.length + 1}` }],
  };
}

// ---- objects and where they are

const never: Day = "9999-12-31";

/** The days on which a loan keeps its objects. Nobody knows when a late one comes back. */
export function keptBy(loan: Loan, today: Day): { from: Day; to: Day } | undefined {
  if (loan.stage === "cancelled") return undefined;
  if (loan.stage === "returned")
    return { from: loan.left ?? loan.from, to: loan.returnedOn ?? loan.to };
  return {
    from: loan.left && loan.left < loan.from ? loan.left : loan.from,
    to: stateOf(loan, today) === "late" ? never : loan.to,
  };
}

/** The loan that stands in the way of lending an object in a period. */
export function inTheWay(objectId: string, from: Day, to: Day, loans: Loan[], today: Day) {
  return loans.find((loan) => {
    if (!isOpen(loan) || !loan.objectIds.includes(objectId)) return false;
    const kept = keptBy(loan, today);
    return kept !== undefined && kept.from <= to && kept.to >= from;
  });
}

/** Why an object cannot be lent in a period, in a few words, or nothing when it is free. */
export function whyNotFree(
  object: CollectionObject,
  from: Day | null,
  to: Day | null,
  loans: Loan[],
  today: Day,
): string | undefined {
  if (object.kept) return "Not lent";
  if (!from || !to) return undefined;
  if (object.treatment && object.treatment.until >= from)
    return `In treatment until ${shortDay(object.treatment.until, today)}`;
  const loan = inTheWay(object.id, from, to, loans, today);
  if (!loan) return undefined;
  return stateOf(loan, today) === "late"
    ? `Not back from ${loan.title}`
    : `${loan.title}, until ${shortDay(loan.to, today)}`;
}

export type ObjectState = "late" | "treatment" | "packed" | "under-way" | "away" | "home";
export const objectStateOrder: ObjectState[] = [
  "late",
  "treatment",
  "packed",
  "under-way",
  "away",
  "home",
];

/** How an object stands today, and the loan that is the reason. */
export function whereIs(object: CollectionObject, loans: Loan[], today: Day) {
  const loan = loans.find(
    (one) => one.objectIds.includes(object.id) && (isAway(one) || one.stage === "packed"),
  );
  let state: ObjectState = "home";
  if (loan) {
    const now = stateOf(loan, today);
    state =
      now === "late"
        ? "late"
        : now === "on-display"
          ? "away"
          : now === "packed"
            ? "packed"
            : "under-way";
  } else if (
    object.treatment &&
    object.treatment.since <= today &&
    object.treatment.until >= today
  ) {
    state = "treatment";
  }
  return { state, loan };
}

export const loansOf = (objectId: string, loans: Loan[]) =>
  loans
    .filter((loan) => loan.objectIds.includes(objectId))
    .sort((one, other) => other.from.localeCompare(one.from));

// ---- the last weeks, one bar for each

export const weeksShown = 26;

const lateIn = (loan: Loan, monday: Day, end: Day) =>
  loan.left !== undefined &&
  loan.to < end &&
  (loan.returnedOn ?? never) > loan.to &&
  (loan.returnedOn ?? never) >= monday;

export function loanBeats(loan: Loan, today: Day): Beat[] {
  return lastWeeks(today, weeksShown).map((monday) => {
    const sunday = addDays(monday, 6);
    const end = sunday < today ? sunday : today;
    const week = `Week of ${shortDay(monday, today)}`;
    const beat = (tone: Beat["tone"], words: string): Beat => ({
      id: monday,
      tone,
      words: `${week}: ${words}`,
    });
    if (loan.stage === "cancelled") return beat("none", "nothing");
    if (loan.returnedOn && loan.returnedOn < monday) return beat("none", "back in the museum");
    if (end < loan.requestedOn) return beat("none", "not asked for yet");
    if (!loan.left || loan.left > end)
      return beat(
        "paused",
        loan.approvedOn && loan.approvedOn <= end ? "being prepared" : "waits for an answer",
      );
    if (lateIn(loan, monday, end)) return beat("wrong", "late");
    const alarm = loan.alarms.find((one) => one.day >= monday && one.day <= sunday);
    if (alarm) return beat("partly", alarm.words);
    return beat("fine", "away, in order");
  });
}

export function objectBeats(object: CollectionObject, loans: Loan[], today: Day): Beat[] {
  const own = loans.filter((loan) => loan.objectIds.includes(object.id) && loan.left);
  return lastWeeks(today, weeksShown).map((monday) => {
    const sunday = addDays(monday, 6);
    const end = sunday < today ? sunday : today;
    const week = `Week of ${shortDay(monday, today)}`;
    const loan = own.find(
      (one) => (one.left ?? never) <= end && (one.returnedOn ?? never) >= monday,
    );
    if (loan && lateIn(loan, monday, end))
      return { id: monday, tone: "wrong", words: `${week}: late from ${loan.title}` };
    if (loan) return { id: monday, tone: "away", words: `${week}: lent for ${loan.title}` };
    if (object.treatment && object.treatment.since <= end && object.treatment.until >= monday)
      return { id: monday, tone: "partly", words: `${week}: in treatment` };
    return { id: monday, tone: "fine", words: `${week}: in its place` };
  });
}

/** A row of bars in one sentence, for whoever does not see it. */
export function beatsInWords(beats: Beat[], names: Partial<Record<Beat["tone"], string>>) {
  const parts = Object.entries(names).flatMap(([tone, name]) => {
    const count = beats.filter((beat) => beat.tone === tone).length;
    return count ? [`${count} ${name}`] : [];
  });
  return `Last ${beats.length} weeks: ${parts.join(", ") || "nothing"}`;
}
