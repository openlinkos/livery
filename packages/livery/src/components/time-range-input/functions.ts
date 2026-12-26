import { getLocalTimeZone, now as nowIn } from "@internationalized/date";
import type { TimeRangeInputFunctions } from "@openlinkos/livery-spec/runtime";
import { readRange } from "../../dates/ranges.ts";
import { readMoment } from "../../dates/values.ts";

/** The two moments that a value of `TimeRangeInput` means now, or at the moment `now`. */
export const resolveTimeRange: TimeRangeInputFunctions["resolveTimeRange"] = (
  value,
  { now, timeZone = getLocalTimeZone() } = {},
) => {
  const at = now === undefined ? nowIn(timeZone) : readMoment(now, timeZone);
  const range = at && readRange(value, timeZone, at);
  if (!range) return undefined;
  return { start: range.start.toAbsoluteString(), end: range.end.toAbsoluteString() };
};
