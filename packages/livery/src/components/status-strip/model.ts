import type { StatusStripProps } from "@openlinkos/livery-spec/runtime";
import { readIntervals, shift } from "../../dates/moments.ts";

type Item = StatusStripProps["items"][number];
export type Status = Item["status"];

/** The worst first. What was not judged is worse than what is known to be good. */
const worst: readonly Status[] = ["danger", "warning", "info", "neutral", "success"];

/** How many intervals had each status, the worst first. */
export function countByStatus(items: readonly Item[]) {
  return worst.flatMap((status) => {
    const count = items.filter((item) => item.status === status).length;
    return count > 0 ? [{ status, count }] : [];
  });
}

/** One tick. It stands for several intervals when there are more than fit. */
export interface Place {
  readonly id: string;
  readonly items: readonly Item[];
  /** The worst one of its intervals. */
  readonly status: Status | undefined;
  readonly start: number;
  readonly end: number;
}

export interface Model {
  /** How many places are empty, at the start. */
  readonly gaps: number;
  readonly places: readonly Place[];
  /** How many intervals have not been measured. */
  readonly missing: number;
  /** When the first place begins, also when it is empty, and when the last one does. */
  readonly start: number;
  readonly last: number;
  readonly distance: number;
}

export function readModel(
  { items, slots }: Pick<StatusStripProps, "items" | "slots">,
  /** How many ticks can be told apart. */
  most: number,
  zone: string,
): Model {
  const { starts, distance } = readIntervals(
    items.map(({ start }) => start),
    zone,
  );
  const missing = Math.max(0, Math.round(slots ?? 0) - items.length);
  const total = missing + items.length;
  const each = Math.max(1, Math.ceil(total / Math.max(1, most)));

  const places: Place[] = [];
  let gaps = 0;
  // From the end, so that the newest place is as full as the others.
  for (let to = total; to > 0; to -= each) {
    const inside = items.slice(Math.max(0, to - each - missing), Math.max(0, to - missing));
    const [first] = inside;
    if (!first) {
      gaps++;
      continue;
    }
    places.unshift({
      id: first.id,
      items: inside,
      status: countByStatus(inside)[0]?.status,
      start: starts[Math.max(0, to - each - missing)] ?? Number.NaN,
      end: shift(starts[to - missing - 1] ?? Number.NaN, distance, 1, zone),
    });
  }
  // Without a distance nobody knows when the empty places begin.
  const unknown = missing > 0 && distance === 0;
  return {
    gaps,
    places,
    missing,
    start: unknown ? Number.NaN : shift(starts[0] ?? Number.NaN, distance, -missing, zone),
    last: starts.at(-1) ?? Number.NaN,
    distance,
  };
}
