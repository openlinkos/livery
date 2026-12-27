import type { Day } from "./days";
import {
  byUrgency,
  type ObjectState,
  objectStateOrder,
  stateOf,
  stateOrder,
  whereIs,
} from "./loans";
import type { Borrower, CollectionObject, Kind, Loan, LoanState, Staff } from "./types";

/** What an address says about a list. */
export type Query = URLSearchParams;

const plain = (text: string) =>
  text
    .toLocaleLowerCase("en")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "");

/** Every word that was typed has to stand somewhere. */
export function finds(typed: string, texts: string[]) {
  const whole = plain(texts.join(" "));
  return plain(typed)
    .split(/\s+/)
    .every((word) => whole.includes(word));
}

const oneOf = <Value extends string>(value: string | null, all: readonly Value[]): Value | null =>
  all.includes(value as Value) ? (value as Value) : null;

/** The column a list is sorted by, as it stands in the address: "ends" or "-ends" for downwards. */
export function sortOf(query: Query, keys: readonly string[]) {
  const written = query.get("sort") ?? "";
  const key = oneOf(written.replace(/^-/, ""), keys);
  return key ? { key, down: written.startsWith("-") } : null;
}

export const loanCounts = stateOrder.filter((state) => state !== "cancelled");

export interface LoanFilters {
  state: LoanState | null;
  typed: string;
  borrower: string | null;
  staff: string | null;
  cancelled: boolean;
}

export const loanFilters = (query: Query): LoanFilters => ({
  state: oneOf(query.get("state"), loanCounts),
  typed: query.get("q") ?? "",
  borrower: query.get("borrower"),
  staff: query.get("staff"),
  cancelled: query.get("cancelled") === "yes",
});

/** The loans of a list in its usual order, and how many of them are in each state. */
export function listLoans(
  loans: Loan[],
  filters: LoanFilters,
  known: { today: Day; borrowers: Borrower[]; staff: Staff[] },
) {
  const { today } = known;
  const nameOf = (all: { id: string; name: string }[], id: string) =>
    all.find((one) => one.id === id)?.name ?? "";
  const others = loans
    .filter((loan) => filters.cancelled || loan.stage !== "cancelled")
    .filter((loan) => !filters.borrower || loan.borrowerId === filters.borrower)
    .filter((loan) => !filters.staff || loan.staffId === filters.staff)
    .filter((loan) => {
      const borrower = known.borrowers.find((one) => one.id === loan.borrowerId);
      return finds(filters.typed, [
        loan.id,
        loan.title,
        borrower?.name ?? "",
        borrower?.city ?? "",
        nameOf(known.staff, loan.staffId),
      ]);
    });
  const counts = Object.fromEntries(
    loanCounts.map((state) => [
      state,
      others.filter((loan) => stateOf(loan, today) === state).length,
    ]),
  ) as Record<LoanState, number>;
  const rows = others
    .filter((loan) => !filters.state || stateOf(loan, today) === filters.state)
    .sort(byUrgency(today));
  return { rows, counts };
}

export interface ObjectFilters {
  state: ObjectState | null;
  typed: string;
  kind: Kind | null;
  lent: "never" | "often" | null;
}

export const objectFilters = (query: Query, kinds: readonly Kind[]): ObjectFilters => ({
  state: oneOf(query.get("state"), objectStateOrder),
  typed: query.get("q") ?? "",
  kind: oneOf(query.get("kind"), kinds),
  lent: oneOf(query.get("lent"), ["never", "often"] as const),
});

export interface ObjectRow {
  object: CollectionObject;
  state: ObjectState;
  /** The loan that keeps it now. */
  loan: Loan | undefined;
  lentTimes: number;
}

export function listObjects(
  objects: CollectionObject[],
  loans: Loan[],
  filters: ObjectFilters,
  today: Day,
) {
  const all: ObjectRow[] = objects.map((object) => ({
    object,
    ...whereIs(object, loans, today),
    lentTimes: loans.filter((loan) => loan.left && loan.objectIds.includes(object.id)).length,
  }));
  const others = all
    .filter(({ object }) => !filters.kind || object.kind === filters.kind)
    .filter(({ lentTimes }) =>
      filters.lent === "never" ? lentTimes === 0 : filters.lent === "often" ? lentTimes > 1 : true,
    )
    .filter(({ object }) =>
      finds(filters.typed, [object.id, object.name, object.maker, object.place]),
    );
  const counts = Object.fromEntries(
    objectStateOrder.map((state) => [state, others.filter((row) => row.state === state).length]),
  ) as Record<ObjectState, number>;
  const rows = others
    .filter((row) => !filters.state || row.state === filters.state)
    .sort(
      (one, other) =>
        objectStateOrder.indexOf(one.state) - objectStateOrder.indexOf(other.state) ||
        one.object.name.localeCompare(other.object.name),
    );
  return { rows, counts };
}
