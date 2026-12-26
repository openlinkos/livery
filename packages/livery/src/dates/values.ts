import {
  type CalendarDate,
  type CalendarDateTime,
  type DateValue,
  fromAbsolute,
  isSameDay,
  parseDate,
  parseDateTime,
  toCalendarDate,
  toZoned,
  type ZonedDateTime,
} from "@internationalized/date";
import { instantOf } from "./moments.ts";

const isDay = (text: string) => /^\d{4}-\d\d-\d\d$/.test(text);

/** A moment as computers write it, without parts of a second that nobody entered. */
export function writeMoment(instant: number): string {
  return new Date(instant).toISOString().replace(".000Z", "Z");
}

/**
 * The day of a text that names a day or a moment, where a moment has the day that it has in the zone.
 * Nothing when it cannot be read.
 */
export function readDay(text: string | null | undefined, zone: string): CalendarDate | null {
  if (text && isDay(text)) {
    try {
      return parseDate(text);
    } catch {
      return null;
    }
  }
  const moment = readMoment(text, zone);
  return moment && toCalendarDate(moment);
}

/** The moment of a text that names a day or a moment, on the clock of the zone. */
export function readMoment(text: string | null | undefined, zone: string): ZonedDateTime | null {
  const instant = text ? instantOf(text, zone) : Number.NaN;
  return Number.isNaN(instant) ? null : fromAbsolute(instant, zone);
}

/** The first moment that is after what a text names. A day is over when the next one begins. */
export function readEnd(text: string | null | undefined, zone: string): ZonedDateTime | null {
  if (!text || !isDay(text)) return readMoment(text, zone);
  const day = readDay(text, zone);
  return day && toZoned(day.add({ days: 1 }), zone);
}

/**
 * What the clock shows, as a moment. In the night in which an hour comes twice it is the first of the
 * two, unless what stood there before was in the second.
 */
export function inZone(
  clock: CalendarDateTime,
  zone: string,
  before: DateValue | null,
): ZonedDateTime {
  const second = toZoned(clock, zone, "later");
  const stays = before && "offset" in before && before.offset === second.offset;
  return stays && isSameDay(before, clock) ? second : toZoned(clock, zone);
}

/**
 * A day or a moment that a person has copied from somewhere: “2026-03-01”, “2026-03-01 08:00”,
 * “2026-03-01T08:00:00Z”. Without a zone it is what the clock in this one shows.
 */
export function readCopied(text: string, zone: string): ZonedDateTime | null {
  const [, day, time, offset] =
    /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d)(?::\d\d(?:\.\d+)?)?( ?(?:Z|UTC|[+-]\d\d:?\d\d))?)?$/.exec(
      text.trim(),
    ) ?? [];
  if (!day) return null;
  try {
    if (!offset) return toZoned(parseDateTime(`${day}T${time ?? "00:00"}`), zone);
    const instant = Date.parse(`${day}T${time}${offset.trim().replace("UTC", "Z")}`);
    return Number.isNaN(instant) ? null : fromAbsolute(instant, zone);
  } catch {
    return null;
  }
}

/** The last moment that is accepted when a text names the limit. */
export function readLast(text: string | null | undefined, zone: string): ZonedDateTime | null {
  const end = readEnd(text, zone);
  return end && text && isDay(text) ? end.subtract({ milliseconds: 1 }) : end;
}

/** What a field of React Aria holds, as this library writes it: a day, or a moment to the minute. */
export function writeValue(value: DateValue | null): string | null {
  if (!value) return null;
  if (!("hour" in value)) return value.toString();
  const full = value.set({ second: 0, millisecond: 0 });
  return "offset" in full ? writeMoment(full.toDate().getTime()) : null;
}

/** The name of a time zone at a moment, as short as the language has it: “GMT+1”, “PST”. */
export function writeZone(instant: number, locale: string, zone: string): string {
  const format = new Intl.DateTimeFormat(locale, { timeZone: zone, timeZoneName: "short" });
  return format.formatToParts(instant).find(({ type }) => type === "timeZoneName")?.value ?? zone;
}

/** Whether a day or a moment is neither before the first nor after the last that is accepted. */
export function isWithin(
  value: DateValue,
  min: DateValue | null | undefined,
  max: DateValue | null | undefined,
): boolean {
  return !(min && value.compare(min) < 0) && !(max && value.compare(max) > 0);
}
