import type { Tone } from "../ledger/components/state";
import { type Day, daysBetween, timeOf } from "./days";
import type { ObjectState } from "./loans";
import type { Finding, Kind, LoanState } from "./types";

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
const whole = format({ day: "numeric", month: "short", year: "numeric" });
const short = format({ day: "numeric", month: "short" });
const withWeekday = format({ weekday: "short", day: "numeric", month: "short", year: "numeric" });

export const longDay = (day: Day) => whole.format(timeOf(day));
export const fullDay = (day: Day) => withWeekday.format(timeOf(day));
/** Without the year when it is the year of today. */
export const shortDay = (day: Day, today: Day) =>
  (day.slice(0, 4) === today.slice(0, 4) ? short : whole).format(timeOf(day));

export const days = (count: number) => `${count} ${count === 1 ? "day" : "days"}`;
export const many = (count: number, one: string, more = `${one}s`) =>
  `${count} ${count === 1 ? one : more}`;

/** "in 3 days", "today", "5 days ago". */
export function fromToday(day: Day, today: Day) {
  const count = daysBetween(today, day);
  if (count === 0) return "today";
  if (count === 1) return "tomorrow";
  if (count === -1) return "yesterday";
  return count > 0 ? `in ${count} days` : `${-count} days ago`;
}

const euros = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
export const money = (value: number) => euros.format(value);

/** The states of a loan: the word, and what its colour says. */
export const loanStates: Record<LoanState, { label: string; tone: Tone; live?: boolean }> = {
  late: { label: "Late", tone: "danger" },
  requested: { label: "Requested", tone: "warning" },
  approved: { label: "Approved", tone: "neutral" },
  packed: { label: "Packed", tone: "info" },
  "under-way": { label: "On its way", tone: "info", live: true },
  "on-display": { label: "On display", tone: "success" },
  returned: { label: "Returned", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

export const objectStates: Record<ObjectState, { label: string; tone: Tone; live?: boolean }> = {
  late: { label: "Not back", tone: "danger" },
  treatment: { label: "In treatment", tone: "warning" },
  packed: { label: "Packed", tone: "info" },
  "under-way": { label: "On its way", tone: "info", live: true },
  away: { label: "On loan", tone: "info" },
  home: { label: "In its place", tone: "success" },
};

export const kinds: Record<Kind, string> = {
  model: "Ship model",
  chart: "Chart",
  instrument: "Instrument",
  painting: "Painting",
  fitting: "Carving or fitting",
  textile: "Textile",
  photograph: "Photograph",
};

export const findings: Record<Finding, { label: string; tone: Tone }> = {
  unchanged: { label: "Unchanged", tone: "success" },
  changed: { label: "Changed", tone: "warning" },
  damaged: { label: "Damaged", tone: "danger" },
};
