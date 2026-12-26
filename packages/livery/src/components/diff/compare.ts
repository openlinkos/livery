import { diffArrays, diffWordsWithSpace } from "diff";

export interface Piece {
  readonly text: string;
  readonly changed: boolean;
}

export interface Row {
  readonly kind: "same" | "added" | "removed";
  /** The places in the two texts, from 1. */
  readonly before?: number;
  readonly after?: number;
  readonly pieces: readonly Piece[];
  /** The text ends with it, without a line break. Only a patch tells. */
  readonly unended?: boolean;
}

/** Rows that belong together, or the place where a patch leaves lines out. */
export type Stretch =
  /** Rows that are `far` from any change are not worth reading. */
  | { readonly kind: "near" | "far"; readonly rows: readonly Row[] }
  | {
      readonly kind: "gap";
      /** The place of the first line that is left out in the older text. */
      readonly first: number;
      readonly count: number;
      /** What the lines after it belong to, or nothing. */
      readonly section: string;
    };

/** Unchanged lines that stand around a change. */
const near = 3;
/** Fewer lines than this are not worth a button. */
const leastFolded = 4;
/** With more changes than this, no comparison is worth the time it takes. */
const mostLines = 3000;
const mostWords = 200;

/** The lines of a text. A line break at the very end starts no line, and how it is written is no difference. */
export const linesOf = (text: string) => {
  const lines = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n");
  return text === "" ? [] : lines;
};

export const whole = (text: string): readonly Piece[] => [{ text, changed: false }];

export function compare(before: string, after: string): readonly Row[] {
  const old = linesOf(before);
  const now = linesOf(after);
  // The same start and end need no comparison. Most changes are small and in one place.
  let start = 0;
  while (start < old.length && start < now.length && old[start] === now[start]) start++;
  let end = 0;
  while (
    end < old.length - start &&
    end < now.length - start &&
    old[old.length - 1 - end] === now[now.length - 1 - end]
  ) {
    end++;
  }

  const rows: Row[] = [];
  let left = 0;
  let right = 0;
  const same = (count: number) => {
    for (let step = 0; step < count; step++) {
      rows.push({
        kind: "same",
        before: ++left,
        after: ++right,
        pieces: whole(now[right - 1] ?? ""),
      });
    }
  };
  const textsOf = (lines: readonly string[], from: number, count: number) =>
    lines.slice(from, from + count).map((text) => ({ text }));
  const change = (removed: number, added: number) => {
    const [out, into] = [textsOf(old, left, removed), textsOf(now, right, added)];
    for (const row of replaced(out, into, left + 1, right + 1)) rows.push(row);
    left += removed;
    right += added;
  };

  same(start);
  const [oldEnd, nowEnd] = [old.length - end, now.length - end];
  for (const [before, after] of inBoth(old.slice(start, oldEnd), now.slice(start, nowEnd))) {
    change(start + before - left, start + after - right);
    same(1);
  }
  change(oldEnd - left, nowEnd - right);
  same(end);
  return rows;
}

interface Text {
  readonly text: string;
  readonly unended?: boolean;
}

/** Lines that took the place of others, the first in the place of the first. */
export function replaced(
  old: readonly Text[],
  now: readonly Text[],
  before: number,
  after: number,
): readonly Row[] {
  const pairs = Array.from({ length: Math.min(old.length, now.length) }, (_, index) =>
    words(old[index]?.text ?? "", now[index]?.text ?? ""),
  );
  return [
    ...old.map(
      ({ text, ...end }, index): Row => ({
        kind: "removed",
        before: before + index,
        pieces: pairs[index]?.[0] ?? whole(text),
        ...end,
      }),
    ),
    ...now.map(
      ({ text, ...end }, index): Row => ({
        kind: "added",
        after: after + index,
        pieces: pairs[index]?.[1] ?? whole(text),
        ...end,
      }),
    ),
  ];
}

/**
 * The lines that stayed, as their places in both texts. A line that only one of the texts has is left
 * out first: it cannot have stayed, and to look for it costs time at every step. Two texts with
 * nothing in common are the most expensive ones otherwise, and there is nothing to find in them.
 */
function inBoth(old: readonly string[], now: readonly string[]): readonly [number, number][] {
  const shared = (lines: readonly string[], others: readonly string[]) => {
    const known = new Set(others);
    return lines.flatMap((line, place) => (known.has(line) ? [{ line, place }] : []));
  };
  const [left, right] = [shared(old, now), shared(now, old)];
  const parts = diffArrays(
    left.map(({ line }) => line),
    right.map(({ line }) => line),
    { maxEditLength: mostLines },
  );
  const pairs: [number, number][] = [];
  let [before, after] = [0, 0];
  for (const { added, removed, count } of parts ?? []) {
    for (let step = 0; step < count; step++) {
      const [one, other] = [left[before], right[after]];
      if (!added) before++;
      if (!removed) after++;
      if (!added && !removed && one && other) pairs.push([one.place, other.place]);
    }
  }
  return pairs;
}

/** What differs within a line, or nothing when the two have little in common. */
function words(
  old: string,
  now: string,
): readonly [readonly Piece[], readonly Piece[]] | undefined {
  const parts = diffWordsWithSpace(old, now, { maxEditLength: mostWords });
  if (!parts) return undefined;
  const common = parts
    .filter(({ added, removed }) => !added && !removed)
    .reduce((sum, { value }) => sum + value.trim().length, 0);
  // Marks all over a line hide more than they show.
  if (common * 2 < Math.max(old.trim().length, now.trim().length)) return undefined;
  const side = (other: "added" | "removed") =>
    parts
      .filter((part) => !part[other])
      .map(({ value, added, removed }) => ({ text: value, changed: added || removed }));
  return [side("added"), side("removed")];
}

/** Cuts the rows where unchanged ones are far from any change. */
export function stretches(rows: readonly Row[]): readonly Stretch[] {
  const found: Stretch[] = [];
  let shown: Row[] = [];
  let at = 0;
  while (at < rows.length) {
    let to = at;
    while (rows[to]?.kind === "same") to++;
    const run = rows.slice(at, to);
    const head = at === 0 ? 0 : near;
    const tail = to === rows.length ? 0 : near;
    if (run.length - head - tail >= leastFolded) {
      shown.push(...run.slice(0, head));
      if (shown.length > 0) found.push({ kind: "near", rows: shown });
      found.push({ kind: "far", rows: run.slice(head, run.length - tail) });
      shown = run.slice(run.length - tail);
    } else {
      shown.push(...run);
    }
    at = to;
    while (at < rows.length && rows[at]?.kind !== "same") shown.push(rows[at++] as Row);
  }
  if (shown.length > 0) found.push({ kind: "near", rows: shown });
  return found;
}
