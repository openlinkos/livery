/** Days are written as "2026-10-14" and counted in UTC, so that no time zone moves them. */
export type Day = string;

const length = 86_400_000;

export const timeOf = (day: Day) => Date.parse(`${day}T00:00:00Z`);
export const dayOf = (time: number): Day => new Date(time).toISOString().slice(0, 10);
export const addDays = (day: Day, days: number): Day => dayOf(timeOf(day) + days * length);
/** How many days lie between two days. Negative when the second is earlier. */
export const daysBetween = (from: Day, to: Day) => Math.round((timeOf(to) - timeOf(from)) / length);

export function addMonths(day: Day, months: number): Day {
  const date = new Date(timeOf(day));
  const wanted = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(wanted, last));
  return dayOf(date.getTime());
}

/** The Monday of the week that a day lies in. */
export function mondayOf(day: Day): Day {
  const weekday = (new Date(timeOf(day)).getUTCDay() + 6) % 7;
  return addDays(day, -weekday);
}

/** The Mondays of the last weeks, the present week last. */
export function lastWeeks(today: Day, count: number): Day[] {
  const now = mondayOf(today);
  return Array.from({ length: count }, (_, index) => addDays(now, (index - count + 1) * 7));
}
