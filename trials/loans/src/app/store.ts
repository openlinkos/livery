import { useSyncExternalStore } from "react";
import { loans } from "../data/loans";
import { objects } from "../data/objects";
import { borrowers, me, staff } from "../data/people";
import { settings, today } from "../data/settings";
import { type Draft, loanFrom, nextId } from "../logic/draft";
import { handOver, type Step, take, withReport } from "../logic/loans";
import type { Courier, Loan, Report, Settings } from "../logic/types";

interface State {
  loans: Loan[];
  couriers: Courier[];
  settings: Settings;
  /** A form for a new loan that was left without being sent or thrown away. */
  draft: Draft | null;
}

let state: State = { loans, couriers: [], settings, draft: null };
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
}

export function useStore(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

/** What does not change while the application runs. */
export const known = { objects, borrowers, staff, today };

export const staffOf = (id: string) => staff.find((one) => one.id === id);
export const borrowerOf = (id: string) => borrowers.find((one) => one.id === id);
export const objectOf = (id: string) => objects.find((one) => one.id === id);
export const user = staffOf(me) ?? { id: me, name: me, role: "" };

type Undo = () => void;

/** Changes some loans and gives back what undoes it. Others that changed since stay as they are. */
function change(ids: string[], how: (loan: Loan) => Loan): { changed: Loan[]; undo: Undo } {
  const before = new Map<string, Loan>();
  const next = state.loans.map((loan) => {
    const changed = ids.includes(loan.id) ? how(loan) : loan;
    if (changed !== loan) before.set(loan.id, loan);
    return changed;
  });
  set({ loans: next });
  return {
    changed: next.filter((loan) => before.has(loan.id)),
    undo: () => set({ loans: state.loans.map((loan) => before.get(loan.id) ?? loan) }),
  };
}

export const store = {
  take: (ids: string[], step: Step) => change(ids, (loan) => take(loan, step, today, user.name)),

  handOver: (ids: string[], staffId: string) =>
    change(ids, (loan) => handOver(loan, staffId, staffOf(staffId)?.name ?? "", today, user.name)),

  report: (id: string, report: Pick<Report, "objectId" | "occasion" | "finding" | "remark">) =>
    change([id], (loan) => withReport(loan, { ...report, day: today, staffId: user.id })),

  addLoan(draft: Draft): { loan: Loan; undo: Undo } {
    const loan = loanFrom(draft, nextId(state.loans, today), today, user);
    set({ loans: [...state.loans, loan], draft: null });
    return {
      loan,
      undo: () => set({ loans: state.loans.filter((one) => one.id !== loan.id) }),
    };
  },
  keepDraft: (draft: Draft | null) => set({ draft }),

  save: (next: Settings) => set({ settings: next }),

  addCourier(courier: Omit<Courier, "id">) {
    const number = Math.max(0, ...state.couriers.map((one) => Number(one.id))) + 1;
    set({ couriers: [...state.couriers, { ...courier, id: String(number) }] });
  },
  removeCourier(id: string): Undo {
    const gone = state.couriers.filter((one) => one.id === id);
    set({ couriers: state.couriers.filter((one) => one.id !== id) });
    return () =>
      set({
        couriers: [...state.couriers, ...gone].sort(
          (one, other) => Number(one.id) - Number(other.id),
        ),
      });
  },
};
