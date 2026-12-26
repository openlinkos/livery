import { fromAbsolute, toCalendarDate } from "@internationalized/date";
import { dateFormat } from "./moments.ts";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

const formats = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormat(locale: string): Intl.RelativeTimeFormat {
  const found = formats.get(locale) ?? new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  formats.set(locale, found);
  return found;
}

export interface Relative {
  readonly text: string;
  /** In how many milliseconds the text will be another one. */
  readonly until: number;
}

/**
 * A moment as seen from now. Below a day it counts what has passed; from then on it counts days on
 * the calendar, so that yesterday is always the day before. Seconds go in steps of ten: to watch
 * them change one by one says nothing.
 */
export function writeRelative(
  instant: number,
  now: number,
  /** For a moment that is a whole day. */
  isDay: boolean,
  locale: string,
  zone: string,
): Relative {
  const distance = instant - now;
  const amount = Math.abs(distance);
  const format = relativeFormat(locale);

  if (!isDay && amount < day) {
    const [step, unit, each] =
      amount < minute
        ? ([10 * second, "second", 10] as const)
        : amount < hour
          ? ([minute, "minute", 1] as const)
          : ([hour, "hour", 1] as const);
    const steps = Math.floor(amount / step);
    // The clocks of two machines are never quite equal, so what is about now is now.
    const text = format.format(Math.sign(distance) * steps * each || 0, unit);
    const passed = amount - steps * step;
    return { text, until: distance < 0 ? step - passed : passed + 1 };
  }

  const today = fromAbsolute(now, zone);
  const that = fromAbsolute(instant, zone);
  const days = calendarDay(that) - calendarDay(today);
  // A moment to come is counted in hours as soon as less than a day is left.
  const left = isDay || distance < day ? Number.POSITIVE_INFINITY : distance - day + 1;
  const until = Math.min(untilMidnight(now, zone), left);
  if (Math.abs(days) < 7) return { text: format.format(days, "day"), until };
  const year = that.year === today.year ? {} : ({ year: "numeric" } as const);
  const options = { month: "short", day: "numeric", ...year } as const;
  return { text: dateFormat(locale, zone, options).format(instant), until };
}

/** Until the day is another one, in milliseconds. */
export function untilMidnight(now: number, zone: string): number {
  const today = toCalendarDate(fromAbsolute(now, zone));
  return today.add({ days: 1 }).toDate(zone).getTime() - now;
}

/** A day as the head of what happened on it: “Today”, “Yesterday”, “Sun, Mar 1”. */
export function writeDay(instant: number, now: number, locale: string, zone: string): string {
  const today = fromAbsolute(now, zone);
  const that = fromAbsolute(instant, zone);
  const days = calendarDay(that) - calendarDay(today);
  if (Math.abs(days) <= 1) {
    const [first = "", ...rest] = relativeFormat(locale).format(days, "day");
    return first.toLocaleUpperCase(locale) + rest.join("");
  }
  const year = that.year === today.year ? {} : ({ year: "numeric" } as const);
  const options = { weekday: "short", month: "short", day: "numeric", ...year } as const;
  return dateFormat(locale, zone, options).format(instant);
}

/** Days since a fixed one, as the calendar on the wall counts them. */
function calendarDay(moment: ReturnType<typeof fromAbsolute>): number {
  return toCalendarDate(moment).toDate("UTC").getTime() / day;
}
