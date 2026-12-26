/**
 * Which entries of a long row have to be drawn when there is room for fewer: of each piece the
 * lowest and the highest, so that no peak gets lost. Gaps stay gaps. In order, first and last
 * included.
 */
export function thin(
  length: number,
  valueAt: (index: number) => number | null | undefined,
  pieces: number,
): readonly number[] {
  if (length <= pieces * 4) return Array.from({ length }, (_, index) => index);
  const kept = new Set<number>([0, length - 1]);
  for (let piece = 0; piece < pieces; piece++) {
    const [from, to] = [piece, piece + 1].map((edge) => Math.floor((edge * length) / pieces));
    let lowest: number | undefined;
    let highest: number | undefined;
    let gap: number | undefined;
    for (let index = from ?? 0; index < (to ?? 0); index++) {
      const value = valueAt(index) ?? null;
      if (value === null) {
        gap ??= index;
        continue;
      }
      if (lowest === undefined || value < (valueAt(lowest) ?? 0)) lowest = index;
      if (highest === undefined || value > (valueAt(highest) ?? 0)) highest = index;
    }
    for (const index of [lowest, highest, gap]) if (index !== undefined) kept.add(index);
  }
  return [...kept].sort((a, b) => a - b);
}

/** Whether an entry stands between two gaps, so that no line would show it. */
export function standsAlone(
  index: number,
  valueAt: (index: number) => number | null | undefined,
): boolean {
  const missing = (at: number) => (valueAt(at) ?? null) === null;
  return !missing(index) && missing(index - 1) && missing(index + 1);
}
