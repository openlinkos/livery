import type { LineChartProps } from "@openlinkos/livery-spec/runtime";
import { ownColours, paint } from "../../charts/paint.ts";
import { standsAlone, thin } from "../../charts/thin.ts";
import { instantOf, usualDistance } from "../../dates/moments.ts";

export interface Point {
  readonly at: number;
  readonly value: number | null;
  /** What the series below adds up to, when they stand on top of each other. */
  readonly base: number;
}

/** One series as it is drawn. */
export interface Drawn {
  readonly id: string;
  readonly label: string;
  readonly status: string | undefined;
  /** The colour. */
  readonly paint: string;
  readonly points: readonly Point[];
  /** Shares its colour and its entry in the legend with others. */
  readonly other: boolean;
}

export interface Note {
  readonly id: string;
  readonly label: string;
  readonly status: string | undefined;
  readonly start: number;
  readonly end: number;
}

/** A moment that can be read. */
export interface Stop {
  readonly at: number;
  /** The value of each drawn series, as measured. Undefined where a series has no point here. */
  readonly values: readonly (number | null | undefined)[];
  readonly notes: readonly Note[];
}

export interface Model {
  readonly start: number;
  readonly end: number;
  readonly lowest: number;
  readonly highest: number;
  readonly hasData: boolean;
  readonly series: readonly Drawn[];
  readonly events: readonly Note[];
  readonly stretches: readonly Note[];
  readonly stops: readonly Stop[];
  /** The usual time between two moments. */
  readonly distance: number;
}

type Raw = readonly { readonly at: number; readonly value: number | null }[];

/** What has to be known before anything is drawn, in instants and numbers. */
export function readModel(
  {
    series,
    figures,
    start,
    end,
    limits = [],
    events = [],
    stretches = [],
  }: Pick<
    LineChartProps,
    "series" | "figures" | "start" | "end" | "limits" | "events" | "stretches"
  >,
  zone: string,
  other: string,
): Model {
  const instant = (at: string | undefined) => (at === undefined ? Number.NaN : instantOf(at, zone));
  const raws = series.map(({ points }) => readPoints(points, zone));
  const all = raws.flatMap((points) => [points[0], points.at(-1)].flatMap((point) => point ?? []));
  const known = (given: number, otherwise: number) => (Number.isNaN(given) ? otherwise : given);
  let from = known(instant(start), Math.min(...all.map(({ at }) => at)));
  let to = known(instant(end), Math.max(...all.map(({ at }) => at)));
  // A single moment stands in the middle of two minutes.
  if (!(to > from)) [from, to] = [Math.min(from, to) - 60_000, Math.max(from, to) + 60_000];

  const seen = raws.map((points) => within(points, from, to));
  const distances = seen.flatMap((points) => usualDistance(points.map(({ at }) => at)) ?? []);
  const distance = distances.length > 0 ? Math.min(...distances) : 60_000;

  const stacked = figures === "parts";
  const merged = stacked || figures === "amounts";
  const slots = groupMoments(seen, distance / 2);
  const drawn = draw(series, seen, slots, { stacked, merged, other });

  const valuesAt = readings(drawn, slots);
  const happened: Note[] = events.map(({ id, label, status, at }) => {
    const when = instant(at);
    return { id, label, status, start: when, end: when };
  });
  const lasted: Note[] = stretches.map(({ id, label, status, start: begin, end: finish }) => ({
    id,
    label,
    status,
    start: instant(begin),
    end: known(instant(finish), to),
  }));

  const heights = drawn.flatMap(({ points }) =>
    points.flatMap(({ value, base }) => (value === null ? [] : [base + value])),
  );
  const stops = addNotes(slots, valuesAt, [...happened, ...lasted], { from, to, distance });
  const levels = limits.map(({ value }) => value).filter(Number.isFinite);
  return {
    start: from,
    end: to,
    ...extent([...heights, ...levels], stacked || figures === "amounts"),
    hasData: heights.length > 0 && stops.length > 0,
    series: drawn,
    events: happened,
    stretches: lasted,
    stops,
    distance,
  };
}

function extent(values: readonly number[], fromZero: boolean) {
  let [lowest, highest] = [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY];
  for (const value of fromZero ? [...values, 0] : values) {
    if (value < lowest) lowest = value;
    if (value > highest) highest = value;
  }
  return Number.isFinite(lowest) ? { lowest, highest } : { lowest: 0, highest: 0 };
}

/** The points in the order of time. One whose moment cannot be read is left out. */
function readPoints(points: LineChartProps["series"][number]["points"], zone: string): Raw {
  const read = points
    .map(({ at, value }) => ({
      at: instantOf(at, zone),
      value: value !== null && Number.isFinite(value) ? value : null,
    }))
    .filter(({ at }) => !Number.isNaN(at));
  const ordered = read.every(({ at }, index) => index === 0 || at >= (read[index - 1]?.at ?? 0));
  return ordered ? read : read.sort((a, b) => a.at - b.at);
}

/** The points between two instants, with one more at each side, to which the line leads on. */
function within(points: Raw, from: number, to: number): Raw {
  const first = points.findIndex(({ at }) => at >= from);
  if (first < 0) return [];
  const last = points.findLastIndex(({ at }) => at <= to);
  if (last < 0) return [];
  return points.slice(Math.max(0, first - 1), last + 2);
}

interface Slot {
  readonly at: number;
  /** For each series the index of its point in this slot. */
  readonly points: readonly (number | undefined)[];
}

/**
 * The moments of all series. Two series are rarely measured in the same millisecond, so points that
 * are closer than half the usual distance are one moment.
 */
function groupMoments(all: readonly Raw[], tolerance: number): readonly Slot[] {
  const entries = all
    .flatMap((points, series) => points.map(({ at }, index) => ({ at, series, index })))
    .sort((a, b) => a.at - b.at);
  const slots: { at: number; points: (number | undefined)[] }[] = [];
  for (const { at, series, index } of entries) {
    const slot = slots.at(-1);
    if (slot && at - slot.at < tolerance && slot.points[series] === undefined) {
      slot.points[series] = index;
    } else {
      const points = new Array<number | undefined>(all.length).fill(undefined);
      points[series] = index;
      slots.push({ at, points });
    }
  }
  return slots;
}

function draw(
  series: LineChartProps["series"],
  raws: readonly Raw[],
  slots: readonly Slot[],
  { stacked, merged, other }: { stacked: boolean; merged: boolean; other: string },
): readonly Drawn[] {
  const own = series.map(({ id, label, status }, index) => ({
    id,
    label,
    status,
    paint: paint(index, status),
    points: (raws[index] ?? []).map((point) => ({ ...point, base: 0 })),
    other: index >= ownColours,
  }));
  const tooMany = merged && series.length > ownColours;
  if (!stacked && !tooMany) return own;

  const valueIn = (slot: Slot, index: number) => {
    const place = slot.points[index];
    return place === undefined ? undefined : raws[index]?.[place]?.value;
  };
  const groups: (typeof own)[number][] = own.slice(0, ownColours);
  const members = groups.map((_, index) => [index]);
  if (tooMany) {
    groups.push({
      id: "livery-other",
      label: other,
      status: undefined,
      paint: paint(ownColours),
      points: [],
      other: true,
    });
    members.push(own.slice(ownColours).map((_, index) => ownColours + index));
  }
  const heights = new Array<number>(slots.length).fill(0);
  return groups.map((group, index) => ({
    ...group,
    points: slots.flatMap((slot, place): Point[] => {
      const values = (members[index] ?? []).map((member) => valueIn(slot, member));
      const numbers = values.filter((value) => typeof value === "number");
      // A part that was not measured at a moment of the others counts as nothing, not as a gap.
      const missing = numbers.length === 0 && values.some((value) => value === null);
      if (missing) return [{ at: slot.at, value: null, base: 0 }];
      if (numbers.length === 0 && !stacked) return [];
      const value = numbers.reduce((sum, number) => sum + number, 0);
      const base = stacked ? (heights[place] ?? 0) : 0;
      heights[place] = base + value;
      return [{ at: slot.at, value, base }];
    }),
  }));
}

/** The value of each drawn series at each moment. */
function readings(
  drawn: readonly Drawn[],
  slots: readonly Slot[],
): readonly (readonly (number | null | undefined)[])[] {
  const rows = slots.map(() => new Array<number | null | undefined>(drawn.length).fill(undefined));
  for (const [column, { points }] of drawn.entries()) {
    let slot = 0;
    for (const { at, value } of points) {
      // Both are in the order of time, so one walk is enough.
      while (slot < slots.length - 1 && (slots[slot + 1]?.at ?? 0) <= at) slot += 1;
      const row = rows[slot];
      if (row) row[column] ??= value;
    }
  }
  return rows;
}

/** Puts the names of events and stretches to the moments, and adds a moment for one far from any. */
function addNotes(
  slots: readonly Slot[],
  values: readonly (readonly (number | null | undefined)[])[],
  notes: readonly Note[],
  { from, to, distance }: { from: number; to: number; distance: number },
): readonly Stop[] {
  const stops = slots
    .map(({ at }, index) => ({ at, values: values[index] ?? [], notes: [] as Note[] }))
    .filter(({ at }) => at >= from && at <= to);
  for (const note of notes) {
    if (!(note.end >= from && note.start <= to)) continue;
    const covers = (at: number) => at >= note.start && at <= note.end;
    let near = stops.filter(({ at }) => covers(at));
    if (near.length === 0) {
      const [closest] = stops
        .filter(({ at }) => Math.abs(at - note.start) <= distance)
        .sort((a, b) => Math.abs(a.at - note.start) - Math.abs(b.at - note.start));
      near = closest ? [closest] : [];
    }
    if (near.length === 0) {
      const own = { at: Math.max(from, note.start), values: [], notes: [] };
      const place = stops.findIndex(({ at }) => at > own.at);
      stops.splice(place < 0 ? stops.length : place, 0, own);
      near = [own];
    }
    for (const stop of near) stop.notes.push(note);
  }
  return stops;
}

/** The points that are worth drawing in a plot of this width, with those that no line would show. */
export function thinned(
  points: readonly Point[],
  width: number,
): readonly (Point & { readonly alone: boolean })[] {
  const valueAt = (index: number) => {
    const point = points[index];
    return point && point.value !== null ? point.base + point.value : null;
  };
  return thin(points.length, valueAt, Math.max(1, Math.round(width))).flatMap((index) => {
    const point = points[index];
    return point ? [{ ...point, alone: standsAlone(index, valueAt) }] : [];
  });
}
