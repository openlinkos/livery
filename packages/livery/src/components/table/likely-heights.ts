import type { VirtualItem } from "@tanstack/react-virtual";
import type { Line } from "./lines.ts";

/** How high a line is before anybody has seen it. */
export interface Heights {
  readonly row?: number | undefined;
  readonly group?: number | undefined;
  readonly detail?: number | undefined;
}

export const kindOf = <Row>({ group, of }: Line<Row>): keyof Heights =>
  group ? "group" : of ? "detail" : "row";

/** So many lines of one height are no accident. */
const enough = 4;

/**
 * What the lines in view say about those that are not there yet. A line that is as high as it was
 * taken to be moves nothing when it is drawn. One that is not has to be drawn a second time, with
 * everything below it in another place, in every frame in which a person scrolls.
 */
export function likelyHeights<Row>(
  lines: readonly Line<Row>[],
  drawn: readonly VirtualItem[],
  sizes: ReadonlyMap<VirtualItem["key"], number>,
  known: Heights,
): Heights {
  const heights: Record<keyof Heights, number[]> = { row: [], group: [], detail: [] };
  for (const { index, key } of drawn) {
    const line = lines[index];
    const size = sizes.get(key);
    if (line && size) heights[kindOf(line)].push(size);
  }
  const likely = (kind: keyof Heights) => {
    const [first, ...others] = heights[kind];
    const before = known[kind];
    if (first === undefined) return before;
    if (others.length >= enough - 1 && others.every((height) => height === first)) return first;
    // Where each has its own, the middle does as well as any, and changing it would move the others.
    return (
      before ??
      Math.round(others.reduce((sum, height) => sum + height, first) / (others.length + 1))
    );
  };
  return { row: likely("row"), group: likely("group"), detail: likely("detail") };
}
