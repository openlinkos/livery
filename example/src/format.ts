import { language } from "./language.ts";
import { day, hour, minute, now, zone } from "./now.ts";

const locale = { en: "en-GB", zh: "zh-CN" }[language];
const written = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { timeZone: zone, ...options });

const clock = written({ hour: "2-digit", minute: "2-digit" });
const short = written({ day: "numeric", month: "short" });
const dated = written({ day: "numeric", month: "short", year: "numeric" });
const long = written({ day: "numeric", month: "long", year: "numeric" });
const full = written({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const month = written({ month: "short" });
const weekday = written({ weekday: "short", day: "numeric", month: "short" });

/** Amounts of time, and where they stand before and after now. */
const lengths = {
  en: {
    minutes: (count: number) => `${count} min`,
    hours: (count: number) => `${count} h`,
    days: (count: number) => `${count} days`,
    daily: (count: number) => `${count} d`,
    both: (hours: string, minutes: string) => `${hours} ${minutes}`,
    ago: (length: string) => `${length} ago`,
    ahead: (length: string) => `in ${length}`,
  },
  zh: {
    minutes: (count: number) => `${count} 分钟`,
    hours: (count: number) => `${count} 小时`,
    days: (count: number) => `${count} 天`,
    daily: (count: number) => `${count} 天`,
    both: (hours: string, minutes: string) => `${hours} ${minutes}`,
    ago: (length: string) => `${length}前`,
    ahead: (length: string) => `${length}后`,
  },
}[language];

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
  /** "Nov", under a chart of a year. */
  month: (at: number) => month.format(at),
  /** "14:30" today, "16 Nov, 09:00" on another day. */
  moment: (at: number) =>
    Math.floor(at / day) === Math.floor(now / day) ? clock.format(at) : full.format(at),
  minutes: (count: number) => lengths.minutes(count),
  /** "5 h", also of parts of an hour. */
  hours: (count: number, digits = 0) =>
    lengths.hours(count).replace(String(count), format.number(count, digits)),
  /** "12 d", where there is no room for the word. */
  days: (count: number) => lengths.daily(count),
  duration: (length: number) => {
    const minutes = Math.round(Math.abs(length) / minute);
    if (minutes < 60) return lengths.minutes(minutes);
    if (minutes < 48 * 60) {
      const rest = minutes % 60;
      const hours = lengths.hours(Math.floor(minutes / 60));
      return rest ? lengths.both(hours, lengths.minutes(rest)) : hours;
    }
    return lengths.days(Math.round(minutes / 1440));
  },
  /** How often something is done, from the number of minutes between: "10 min", "2 h", "1 d". */
  every: (minutes: number) =>
    minutes < 60
      ? lengths.minutes(minutes)
      : minutes < 1440
        ? lengths.hours(minutes / 60)
        : lengths.daily(minutes / 1440),
  /** "6 min ago", "in 4 h". */
  relative: (at: number) => {
    const length = Math.abs(at - now);
    const rough =
      length < hour
        ? lengths.minutes(Math.max(1, Math.round(length / minute)))
        : length < 2 * day
          ? lengths.hours(Math.round(length / hour))
          : lengths.days(Math.round(length / day));
    return at <= now ? lengths.ago(rough) : lengths.ahead(rough);
  },
};
