import {
  type CalendarDateTime,
  fromAbsolute,
  parseDate,
  parseDateTime,
  toCalendarDate,
  toCalendarDateTime,
  toZoned,
  type ZonedDateTime,
} from "@internationalized/date";

import { report } from "../foundation/report.ts";

const second = 1000;
const minute = 60 * second;
const hour = 60 * minute;
const day = 24 * hour;

/** Whether a moment that a project gives is a whole day. */
export const isWholeDay = (at: string) => /^\d{4}-\d{2}-\d{2}$/.test(at);

const hasNoZone = (at: string) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(at);

const isIso = (at: string) =>
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})$/.test(at);

const told = new Set<string>();
/** The first of each kind. A chart may have thousands of them, all with the same mistake. */
function reportOnce(kind: string, mistake: string): void {
  if (told.has(kind)) return;
  told.add(kind);
  report(mistake);
}

/**
 * The instant of a moment that a project gives. A day without a time begins at midnight where the
 * reader is, unlike in `Date`, which takes it for midnight in Greenwich. Not a number when it cannot
 * be read.
 */
export function instantOf(at: string, zone: string): number {
  try {
    if (isWholeDay(at)) return toZoned(parseDate(at), zone).toDate().getTime();
    if (hasNoZone(at)) {
      reportOnce(
        "zone",
        `The moment “${at}” does not say in which time zone it is, and is read in ${zone}. Write ` +
          `“${at}Z” when it is in UTC, or the offset: “${at}+01:00”.`,
      );
      return toZoned(parseDateTime(at), zone).toDate().getTime();
    }
  } catch {
    // Such as the thirtieth of February.
  }
  const instant = hasNoZone(at) || isWholeDay(at) ? Number.NaN : Date.parse(at);
  if (Number.isNaN(instant)) {
    reportOnce(
      "unreadable",
      `“${at}” is no moment that can be read, so nothing is shown for it. Write it as in ISO 8601: ` +
        "“2026-03-01T08:00:00Z”, or “2026-03-01” for a day.",
    );
  }
  if (!Number.isNaN(instant) && !isIso(at)) {
    reportOnce(
      "form",
      `“${at}” is not written as in ISO 8601, so every browser reads it in its own way, and some ` +
        "not at all. Write “2026-03-01T08:00:00Z”.",
    );
  }
  return instant;
}

const formats = new Map<string, Intl.DateTimeFormat>();

export function dateFormat(
  locale: string,
  zone: string,
  options: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
  const key = `${locale} ${zone} ${JSON.stringify(options)}`;
  const found = formats.get(key) ?? new Intl.DateTimeFormat(locale, { ...options, timeZone: zone });
  formats.set(key, found);
  return found;
}

const date = { year: "numeric", month: "short", day: "numeric" } as const;

/** A moment as it is read at the cursor: with seconds only where they tell two moments apart. */
export function writeInstant(
  instant: number,
  locale: string,
  zone: string,
  { distance = minute }: { readonly distance?: number } = {},
): string {
  const midnight = fromAbsolute(instant, zone);
  const isDay = distance >= day && midnight.hour === 0 && midnight.minute === 0;
  const options = isDay
    ? ({ ...date, weekday: "short" } as const)
    : ({ dateStyle: "medium", timeStyle: distance < minute ? "medium" : "short" } as const);
  return dateFormat(locale, zone, options).format(instant);
}

/** An interval: “Mar 1, 2026, 12:00 – 1:00 PM”, or the day, the month or the year when it is one. */
export function writeInterval(start: number, end: number, locale: string, zone: string): string {
  const [from, to] = [fromAbsolute(start, zone), fromAbsolute(end, zone)];
  const midnight = ({ hour, minute, second }: ZonedDateTime) => hour + minute + second === 0;
  if (!midnight(from) || !midnight(to) || end <= start) {
    const timeStyle = (end - start) % minute === 0 ? "short" : "medium";
    return dateFormat(locale, zone, { dateStyle: "medium", timeStyle }).formatRange(
      start,
      Math.max(start, end),
    );
  }
  const same = (next: ZonedDateTime) => next.compare(to) === 0;
  if (same(from.add({ days: 1 }))) {
    return dateFormat(locale, zone, { ...date, weekday: "short" }).format(start);
  }
  if (from.day === 1 && same(from.add({ months: 1 }))) {
    return dateFormat(locale, zone, { year: "numeric", month: "long" }).format(start);
  }
  if (from.day === 1 && from.month === 1 && same(from.add({ years: 1 }))) {
    return dateFormat(locale, zone, { year: "numeric" }).format(start);
  }
  // The end is the first moment that no longer belongs to it, and a range of days names the last.
  return dateFormat(locale, zone, date).formatRange(start, end - 1);
}

interface TickStep {
  readonly unit: "seconds" | "minutes" | "hours" | "days" | "months" | "years";
  readonly amount: number;
  /** About how long it is, to choose one. */
  readonly length: number;
}

const tickSteps: readonly TickStep[] = [
  ...[1, 5, 15, 30].map(
    (amount) => ({ unit: "seconds", amount, length: amount * second }) as const,
  ),
  ...[1, 5, 15, 30].map(
    (amount) => ({ unit: "minutes", amount, length: amount * minute }) as const,
  ),
  ...[1, 2, 3, 6, 12].map((amount) => ({ unit: "hours", amount, length: amount * hour }) as const),
  ...[1, 2, 7].map((amount) => ({ unit: "days", amount, length: amount * day }) as const),
  ...[1, 3, 6].map((amount) => ({ unit: "months", amount, length: amount * 30.4 * day }) as const),
  ...[1, 2, 5, 10, 20, 50, 100].map(
    (amount) => ({ unit: "years", amount, length: amount * 365.25 * day }) as const,
  ),
];

export interface TimeTick {
  readonly instant: number;
  readonly label: string;
}

/**
 * Round moments between two instants, at most `most` of them, on the clock and the calendar of the
 * reader's time zone. A step on the clock stays on round hours when the clock is put forward or back.
 */
export const timeTicks = (start: number, end: number, most: number, locale: string, zone: string) =>
  ticksBetween(start, end, locale, zone)(most);

/**
 * The same, to be asked again and again until the names fit. A calendar is slow to ask, so what a
 * step gives is worked out once.
 */
export function ticksBetween(
  start: number,
  end: number,
  locale: string,
  zone: string,
): (most: number) => readonly TimeTick[] {
  const known = new Map<TickStep, readonly TimeTick[]>();
  return (most) => {
    if (!(end > start) || most < 1) return [];
    const step = tickSteps.find(({ length }) => (end - start) / length <= most);
    const last = tickSteps.at(-1);
    if (!step) return last ? ticksOf(last, start, end, most, locale, zone) : [];
    const ticks = known.get(step) ?? ticksOf(step, start, end, most, locale, zone);
    known.set(step, ticks);
    return ticks;
  };
}

function ticksOf(
  step: TickStep,
  start: number,
  end: number,
  most: number,
  locale: string,
  zone: string,
): readonly TimeTick[] {
  const { unit, amount } = step;
  let wall = floor(toCalendarDateTime(fromAbsolute(start, zone)), step);
  const instants: number[] = [];
  // Twice as many as wanted is a lot, for steps that are shorter than they are on average.
  for (let round = 0; round < most * 2 + 4; round++) {
    const zoned = toZoned(wall, zone);
    const instant = zoned.toDate().getTime();
    if (instant > end) break;
    // An hour that the clock leaves out comes out as another one, which is no round moment.
    const exists = zoned.hour === wall.hour && zoned.minute === wall.minute;
    if (instant >= start && exists && instant !== instants.at(-1)) instants.push(instant);
    wall = wall.add({ [unit]: amount });
  }
  return instants.map((instant) => ({ instant, label: tickLabel(instant, unit, locale, zone) }));
}

/** The last round moment before, on the wall. */
function floor(wall: CalendarDateTime, { unit, amount }: TickStep): CalendarDateTime {
  const down = (value: number) => value - (value % amount);
  switch (unit) {
    case "seconds":
      return wall.set({ second: down(wall.second), millisecond: 0 });
    case "minutes":
      return wall.set({ minute: down(wall.minute), second: 0, millisecond: 0 });
    case "hours":
      return wall.set({ hour: down(wall.hour), minute: 0, second: 0, millisecond: 0 });
    case "days": {
      const start = toCalendarDate(wall);
      // Steps of several days are counted from a fixed one, so that they stay while time goes on.
      // It was a Monday, so that steps of a week begin with one.
      const since = Math.floor(start.toDate("UTC").getTime() / day) - 4;
      return toCalendarDateTime(start.subtract({ days: ((since % amount) + amount) % amount }));
    }
    case "months":
      return toCalendarDateTime(
        toCalendarDate(wall).set({ month: down(wall.month - 1) + 1, day: 1 }),
      );
    case "years":
      return toCalendarDateTime(
        toCalendarDate(wall).set({ year: Math.max(1, down(wall.year)), month: 1, day: 1 }),
      );
  }
}

/** Where a day, or a year, begins among smaller steps, the tick names it. */
function tickLabel(instant: number, unit: TickStep["unit"], locale: string, zone: string): string {
  const wall = fromAbsolute(instant, zone);
  const write = (options: Intl.DateTimeFormatOptions) =>
    dateFormat(locale, zone, options).format(instant);
  if (unit === "years") return write({ year: "numeric" });
  if (unit === "months") {
    return write(wall.month === 1 ? { year: "numeric" } : { month: "short" });
  }
  if (unit === "days" || wall.hour + wall.minute + wall.second === 0) {
    return write({ month: "short", day: "numeric" });
  }
  return write({ timeStyle: unit === "seconds" ? "medium" : "short" });
}

/** The usual distance between moments, which are in order. The middle one, as some are missing. */
export function usualDistance(instants: readonly number[]): number | undefined {
  const distances = instants
    .slice(1)
    .map((instant, index) => instant - (instants[index] ?? instant))
    .filter((distance) => distance > 0)
    .sort((a, b) => a - b);
  return distances[Math.floor(distances.length / 2)];
}

/**
 * When intervals begin, and how long they usually are. The distance is `0` when nothing says so; a
 * single day is still a day long.
 */
export function readIntervals(
  starts: readonly (string | undefined)[],
  zone: string,
): { readonly starts: readonly number[]; readonly distance: number } {
  const instants = starts.map((start) =>
    start === undefined ? Number.NaN : instantOf(start, zone),
  );
  const known = instants.filter((instant) => !Number.isNaN(instant));
  const isDay = starts.some((start) => start?.length === 10);
  return { starts: instants, distance: usualDistance(known) ?? (isDay ? day : 0) };
}

/**
 * The moment some intervals further, or back: a day and a month are not always equally long, so
 * they are counted on the calendar.
 */
export function shift(start: number, distance: number, times: number, zone: string): number {
  if (Number.isNaN(start)) return start;
  const from = fromAbsolute(start, zone);
  const days = Math.round(distance / day);
  const rest = Math.abs(distance - days * day);
  // An hour more or less is a change of the clock.
  if (days < 1 || rest > hour) return start + distance * times;
  const isMonth = days >= 28 && days <= 31 && from.day === 1;
  const isYear = days >= 365 && days <= 366;
  const step = isMonth ? { months: times } : isYear ? { years: times } : { days: days * times };
  return from.add(step).toDate().getTime();
}

/** A moment in a few letters, for the end of a scale: the day when it covers several, else the time. */
export function writeBrief(
  instant: number,
  length: number,
  distance: number,
  locale: string,
  zone: string,
): string {
  const days = length > 1.5 * day || distance >= day;
  const options: Intl.DateTimeFormatOptions = days
    ? { month: "short", day: "numeric" }
    : { timeStyle: "short" };
  return dateFormat(locale, zone, options).format(instant);
}
