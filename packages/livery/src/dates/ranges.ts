import { type DateTimeDuration, parseDuration, type ZonedDateTime } from "@internationalized/date";
import { writeInterval } from "./moments.ts";
import { readEnd, readMoment } from "./values.ts";

const units = ["years", "months", "weeks", "days", "hours", "minutes", "seconds"] as const;

export interface Range {
  readonly start: ZonedDateTime;
  /** The first moment that no longer belongs to it. */
  readonly end: ZonedDateTime;
}

/** A length, as ISO 8601 writes it. Nothing when it cannot be read, is empty or goes backwards. */
export function readLength(text: string): DateTimeDuration | null {
  try {
    const length = parseDuration(text);
    const amounts = units.map((unit) => length[unit] ?? 0);
    const whole = amounts.every((amount) => Number.isInteger(amount) && amount >= 0);
    return whole && amounts.some((amount) => amount > 0) ? length : null;
  } catch {
    return null;
  }
}

/**
 * The two moments of a value: a length until now, or two moments with a slash between them. One of
 * the two may be a length, which begins or ends at the other.
 */
export function readRange(
  text: string | null | undefined,
  zone: string,
  now: ZonedDateTime,
): Range | null {
  if (!text) return null;
  const length = readLength(text);
  if (length) return { start: now.subtract(length), end: now };
  const [first = "", second = "", ...rest] = text.split("/");
  const [before, after] = [readLength(first), readLength(second)];
  const given = before ? null : readMoment(first, zone);
  const end = after ? (given?.add(after) ?? null) : readEnd(second, zone);
  const start = before ? (end?.subtract(before) ?? null) : given;
  return start && end && rest.length === 0 && start.compare(end) < 0 ? { start, end } : null;
}

/** “24 hours”, “1 day and 12 hours”, as the language counts. */
export function writeLength(length: DateTimeDuration, locale: string): string {
  const amounts = units.flatMap((unit) => {
    const amount = length[unit];
    if (!amount) return [];
    const options = { style: "unit", unit: unit.slice(0, -1), unitDisplay: "long" } as const;
    return [new Intl.NumberFormat(locale, options).format(amount)];
  });
  return new Intl.ListFormat(locale, { type: "unit", style: "long" }).format(amounts);
}

/** Two moments in words. Whole days, months and years are said as such. */
export function writeRange({ start, end }: Range, locale: string, zone: string): string {
  return writeInterval(start.toDate().getTime(), end.toDate().getTime(), locale, zone);
}

/*
 * A person says that the seventh is the last day, and that it ends at 23:59. A program says that it
 * ends when the eighth begins. The field for the end speaks like a person, the value like a program.
 */

/** The end as the field shows it. */
export function toLastMinute(end: ZonedDateTime): ZonedDateTime {
  return end.hour === 0 && end.minute === 0 ? end.subtract({ minutes: 1 }) : end;
}

/** The end that a person means who enters this. */
export function fromLastMinute(shown: ZonedDateTime): ZonedDateTime {
  const isLast = shown.hour === 23 && shown.minute === 59;
  return isLast ? shown.set({ second: 0, millisecond: 0 }).add({ minutes: 1 }) : shown;
}
