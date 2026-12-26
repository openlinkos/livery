import type { TerminalRecording, TerminalSize } from "@openlinkos/livery-spec/runtime";

/** A recording as it is played, whatever it was given as. */
export interface Film extends TerminalSize {
  readonly events: TerminalRecording["events"];
  /** When it ends. That can be after the last thing that was written. */
  readonly length: number;
  /** What the file says about the time in which nothing happens. */
  readonly idleLimit: number | undefined;
  /** The marks in the file. */
  readonly marks: readonly { readonly position: number; readonly label: string }[];
}

type Json = Readonly<Record<string, unknown>>;
const isObject = (value: unknown): value is Json =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const isCount = (value: unknown): value is number => Number.isInteger(value) && Number(value) > 0;

const parse = (line: string): unknown => {
  try {
    return JSON.parse(line);
  } catch {
    return undefined;
  }
};

/** What a project gives as data, or undefined for the text of something else than a recording. */
export function filmOf(recording: string | TerminalRecording): Film | undefined {
  if (typeof recording === "string") return readAsciicast(recording);
  const { columns, rows, events } = recording;
  const length = events.at(-1)?.[0] ?? 0;
  return { columns, rows, events, length, idleLimit: undefined, marks: [] };
}

/**
 * Reads the text of an asciicast file: a line about the whole, then one for each event. In version 2
 * an event has the seconds since the start, in version 3 those since the event before.
 */
function readAsciicast(text: string): Film | undefined {
  const [first = "", ...lines] = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"));
  const head = parse(first);
  if (!isObject(head) || (head.version !== 2 && head.version !== 3)) return undefined;
  const term = head.version === 3 && isObject(head.term) ? head.term : head;
  const [columns, rows] = head.version === 3 ? [term.cols, term.rows] : [term.width, term.height];
  if (!isCount(columns) || !isCount(rows)) return undefined;

  const events: (readonly [number, string | TerminalSize])[] = [];
  const marks: { position: number; label: string }[] = [];
  let now = 0;
  for (const [index, line] of lines.entries()) {
    const event = parse(line);
    if (!Array.isArray(event) || typeof event[0] !== "number" || typeof event[1] !== "string") {
      // Whoever was recording was cut off in the middle of a line.
      if (index === lines.length - 1) break;
      return undefined;
    }
    const [time, kind, data] = event as [number, string, unknown];
    now = Math.max(now, head.version === 3 ? now + time : time);
    if (kind === "o" && typeof data === "string") events.push([now, data]);
    if (kind === "m") marks.push({ position: now, label: typeof data === "string" ? data : "" });
    const size = kind === "r" && /^(\d+)x(\d+)$/.exec(String(data));
    if (size && Number(size[1]) > 0 && Number(size[2]) > 0) {
      events.push([now, { columns: Number(size[1]), rows: Number(size[2]) }]);
    }
  }
  const limit = head.idle_time_limit;
  const idleLimit = typeof limit === "number" && limit > 0 ? limit : undefined;
  return { columns, rows, events, length: now, idleLimit, marks };
}

/** Whether two recordings are the same one, which a project can write anew at each render. */
export function isSameRecording(
  one: string | TerminalRecording,
  other: string | TerminalRecording,
): boolean {
  if (one === other) return true;
  if (typeof one === "string" || typeof other === "string") return false;
  if (one.columns !== other.columns || one.rows !== other.rows) return false;
  if (one.events === other.events) return true;
  return (
    one.events.length === other.events.length &&
    one.events.every(([seconds, data], index) => {
      const [at, what] = other.events[index] ?? [];
      if (at !== seconds) return false;
      if (typeof data === "string" || typeof what !== "object") return data === what;
      return data.columns === what.columns && data.rows === what.rows;
    })
  );
}

/** How the time of a recording passes while it is played: what took too long is shortened. */
export interface Pace {
  /** How long it takes to play all of it. */
  readonly length: number;
  /** Where one is when it has been played for so long, in seconds of the recording. */
  readonly recorded: (played: number) => number;
  /** How long it is played until one is there. */
  readonly played: (recorded: number) => number;
}

export function paceOf({ events, length }: Film, idleLimit: number | undefined): Pace {
  const limit = idleLimit !== undefined && idleLimit > 0 ? idleLimit : Number.POSITIVE_INFINITY;
  // The moments at which something happens, once each, with those of the start and the end.
  const recorded = [0];
  const played = [0];
  for (const at of [...events.map(([seconds]) => seconds), length]) {
    const gap = at - (recorded.at(-1) ?? 0);
    if (gap <= 0) continue;
    recorded.push(at);
    played.push((played.at(-1) ?? 0) + Math.min(gap, limit));
  }
  /** In a time that is shortened, the clock of the recording runs faster and leaves nothing out. */
  const from = (one: readonly number[], other: readonly number[]) => (value: number) => {
    let [low, high] = [0, one.length - 1];
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if ((one[middle] ?? 0) <= value) low = middle;
      else high = middle - 1;
    }
    const [start = 0, next = start] = [one[low], one[low + 1]];
    const [base = 0, goal = base] = [other[low], other[low + 1]];
    return next > start ? base + ((value - start) / (next - start)) * (goal - base) : base;
  };
  return {
    length: played.at(-1) ?? 0,
    recorded: from(played, recorded),
    played: from(recorded, played),
  };
}

/** Hours only where there are any: `1:05`, `2:04:09`. */
export function clock(seconds: number, longest: number): string {
  const whole = Math.floor(seconds);
  const two = (value: number) => String(value).padStart(2, "0");
  const [hours, minutes] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60];
  const rest = two(whole % 60);
  return longest >= 3600 ? `${hours}:${two(minutes)}:${rest}` : `${minutes}:${rest}`;
}
