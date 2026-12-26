import { scaleLinear } from "d3-scale";
import { type Measured, stepFor } from "../foundation/figures.ts";

export interface ValueScale {
  readonly from: number;
  readonly to: number;
  /** Round values, the lowest first. */
  readonly ticks: readonly number[];
  /** Where a value stands: 0 at the lower end, 1 at the upper one. */
  share(value: number): number;
}

/**
 * The scale of values. It starts at zero, because a scale that does not makes small changes look
 * large, and ends at a round value above the highest one. `min` and `max` change that as far as the
 * values allow.
 */
export function valueScale(
  {
    lowest,
    highest,
    min,
    max,
  }: {
    readonly lowest: number;
    readonly highest: number;
    readonly min?: number | undefined;
    readonly max?: number | undefined;
  },
  { measure }: Measured,
  most: number,
): ValueScale {
  const bottom = Math.min(min ?? 0, lowest);
  const reach = Math.max(max ?? (min === undefined ? 0 : bottom), highest);
  // Values that are all the same, or all zero, still need a scale with some height.
  const top = reach > bottom ? reach : bottom + stepFor(measure, bottom).size;
  // Round in the unit that is written: an hour is 60 minutes, and not 100.
  const { size } = stepFor(measure, Math.max(Math.abs(top), Math.abs(bottom)));
  const scale = scaleLinear().domain([bottom / size, top / size]);
  const count = Math.max(1, most);
  const nice = scale.copy().nice(count).domain();
  const from = bottom === (min ?? 0) ? bottom : (nice[0] ?? 0) * size;
  const to = top === max ? top : (nice[1] ?? 1) * size;
  const ticks = scale
    .domain([from / size, to / size])
    .ticks(count)
    .map((tick) => tick * size);
  return { from, to, ticks, share: (value) => (value - from) / (to - from) };
}
