import { known } from "../app/store";
import { State } from "../ledger/components/state";
import { daysLate, stateOf, whereIs } from "../logic/loans";
import type { CollectionObject, Loan } from "../logic/types";
import { days, loanStates, objectStates } from "../logic/words";

/** The state of a loan at its name. Only what is well shows no word. */
export function LoanStateMark({ loan }: { loan: Loan }) {
  const state = stateOf(loan, known.today);
  const { label, tone, live } = loanStates[state];
  const words = state === "late" ? `${days(daysLate(loan, known.today))} late` : label;
  return <State tone={tone} label={words} live={live} dot={state === "on-display"} />;
}

export function ObjectStateMark({ object, loans }: { object: CollectionObject; loans: Loan[] }) {
  const { state } = whereIs(object, loans, known.today);
  const { label, tone, live } = objectStates[state];
  return <State tone={tone} label={label} live={live} dot={state === "home"} />;
}
