import { Meter as BaseMeter } from "@base-ui/react/meter";
import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { Tone } from "../lib/tone";

export interface MeterProps {
  /** From 0 to 1. */
  value: number;
  /** From 0 to 1: below it, or above it, something has to be done. It is a notch in the plane. */
  limit?: number;
  /** Without one it is the plane of an amount. */
  tone?: Tone;
  /** What it is the level of. */
  label: string;
  /** The level in words, such as "61,400 of 240,000 litres". */
  words: string;
}

/** An amount out of a whole. */
export function Meter({ value, limit, tone, label, words }: MeterProps) {
  return (
    <BaseMeter.Root
      // More than the whole, such as a delivery beyond the room for it, ends where the whole does.
      value={Math.min(1, value) * 100}
      aria-label={label}
      getAriaValueText={() => words}
      className="docket-meter"
      data-tone={tone}
    >
      <BaseMeter.Track className="docket-meter-track">
        <BaseMeter.Indicator className="docket-meter-fill" />
      </BaseMeter.Track>
      {limit !== undefined && <i style={{ left: `${limit * 100}%` }} />}
    </BaseMeter.Root>
  );
}

export interface ProgressProps {
  /** From 0 to 1, or null while nobody can say how long it takes. */
  value: number | null;
  /** What is being done. */
  label: string;
}

/** How far something has come that ends. */
export function Progress({ value, label }: ProgressProps) {
  return (
    <BaseProgress.Root
      value={value === null ? null : value * 100}
      aria-label={label}
      className="docket-meter"
      data-tone="info"
    >
      <BaseProgress.Track className="docket-meter-track">
        <BaseProgress.Indicator className="docket-meter-fill" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
