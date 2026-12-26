import { day, hour, minute, now, zone } from "./now.ts";

const locale = "en-GB";
const written = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { timeZone: zone, ...options });

const clock = written({ hour: "2-digit", minute: "2-digit" });
const short = written({ day: "numeric", month: "short" });
const dated = written({ day: "numeric", month: "short", year: "numeric" });
const long = written({ day: "numeric", month: "long", year: "numeric" });
const full = written({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const weekday = written({ weekday: "short", day: "numeric", month: "short" });

/** How the application writes numbers and times. A style shows what these return and changes nothing. */
export const format = {
  number: (value: number, digits = 0) =>
    value
      .toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })
      .replace("-", "−"),
  time: (at: number) => clock.format(at),
  date: (at: number) => short.format(at),
  /** "14 Nov 2026", for a field. */
  dayAndYear: (at: number) => dated.format(at),
  longDate: (at: number) => long.format(at),
  dateTime: (at: number) => full.format(at),
  weekday: (at: number) => weekday.format(at),
  /** "14:30" today, "16 Nov, 09:00" on another day. */
  moment: (at: number) =>
    Math.floor(at / day) === Math.floor(now / day) ? clock.format(at) : full.format(at),
  duration: (length: number) => {
    const minutes = Math.round(Math.abs(length) / minute);
    if (minutes < 60) return `${minutes} min`;
    if (minutes < 48 * 60) {
      const rest = minutes % 60;
      return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
    }
    return `${Math.round(minutes / 1440)} days`;
  },
  /** "6 min ago", "in 4 h". */
  relative: (at: number) => {
    const length = Math.abs(at - now);
    const rough =
      length < hour
        ? `${Math.max(1, Math.round(length / minute))} min`
        : length < 2 * day
          ? `${Math.round(length / hour)} h`
          : `${Math.round(length / day)} days`;
    return at <= now ? `${rough} ago` : `in ${rough}`;
  },
};
