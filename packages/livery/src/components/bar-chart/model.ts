import type { BarChartProps } from "@openlinkos/livery-spec/runtime";
import { ownColours, paint } from "../../charts/paint.ts";
import { readIntervals, shift } from "../../dates/moments.ts";

/** What the amounts of an entry are, with those after the sixth as one. */
export interface Group {
  readonly id: string;
  readonly label: string;
  readonly status: string | undefined;
  /** The colour. */
  readonly paint: string;
}

export interface Bar extends Group {
  /** The ends of the bar as values. It grows from the first to the second. */
  readonly from: number;
  readonly to: number;
}

export interface Entry {
  readonly id: string;
  readonly label: string;
  /** For an interval of time: when it begins and ends. */
  readonly interval: readonly [number, number] | undefined;
  /** One amount for each group. `null` when it is not known. */
  readonly amounts: readonly (number | null)[];
  /** The sum of what is known. `null` when nothing is. */
  readonly total: number | null;
  /** Bars that stand on top of each other share a track. */
  readonly tracks: readonly (readonly Bar[])[];
  /** Where it leads. */
  readonly href: string | undefined;
}

export interface Model {
  readonly groups: readonly Group[];
  readonly entries: readonly Entry[];
  readonly lowest: number;
  readonly highest: number;
  readonly hasData: boolean;
}

const finite = (value: number | null | undefined) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

export function readModel(
  { label, items, series, figures }: Pick<BarChartProps, "label" | "items" | "series" | "figures">,
  zone: string,
  other: string,
): Model {
  const all = (series ?? []).map(({ id, label: name, status }, index) => ({
    id,
    label: name,
    status,
    paint: paint(index, status),
    members: [id],
  }));
  const rest = all.slice(ownColours);
  const groups =
    series === undefined
      ? [{ id: "value", label, status: undefined, paint: paint(0), members: [] }]
      : rest.length === 0
        ? all
        : [
            ...all.slice(0, ownColours),
            {
              id: "livery-other",
              label: other,
              status: undefined,
              paint: paint(ownColours),
              members: rest.map(({ id }) => id),
            },
          ];

  const { starts, distance } = readIntervals(
    items.map(({ start }) => start),
    zone,
  );

  const entries = items.map(({ id, label: name, start, value, values, href }, index): Entry => {
    const amounts = groups.map(({ members }) => {
      if (series === undefined) return finite(value);
      // What is left out is nothing. Only `null` is not known.
      const given = members.map((member) =>
        finite(values?.[member] === undefined ? 0 : values[member]),
      );
      const known = given.filter((amount) => amount !== null);
      return known.length > 0 ? sum(known) : null;
    });
    const known = amounts.filter((amount) => amount !== null);
    const bars = amounts.map((amount, place): Bar | undefined => {
      const group = groups[place];
      return group && amount ? { ...group, from: 0, to: amount } : undefined;
    });
    const tracks =
      figures === "amounts"
        ? bars.map((bar) => (bar ? [bar] : []))
        : [stack(bars.filter((bar) => bar !== undefined))];
    const begin = starts[index] ?? Number.NaN;
    const next = starts[index + 1] ?? Number.NaN;
    const interval = (): Entry["interval"] => {
      if (Number.isNaN(begin)) return undefined;
      const end = shift(begin, distance, 1, zone);
      return [begin, next > begin ? Math.min(next, end) : end];
    };
    return {
      id,
      label: name ?? start ?? id,
      interval: interval(),
      amounts,
      total: known.length > 0 ? sum(known) : null,
      tracks,
      href,
    };
  });

  let [lowest, highest] = [0, 0];
  for (const { tracks } of entries) {
    for (const { to } of tracks.flat()) {
      lowest = Math.min(lowest, to);
      highest = Math.max(highest, to);
    }
  }
  return {
    groups,
    entries,
    lowest,
    highest,
    hasData: entries.some(({ total }) => total !== null),
  };
}

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** What is more than nothing goes one way from zero, and what is less the other way. */
function stack(bars: readonly Bar[]): readonly Bar[] {
  let [below, above] = [0, 0];
  return bars.map((bar) => {
    const amount = bar.to;
    if (amount < 0) {
      below += amount;
      return { ...bar, from: below - amount, to: below };
    }
    above += amount;
    return { ...bar, from: above - amount, to: above };
  });
}
