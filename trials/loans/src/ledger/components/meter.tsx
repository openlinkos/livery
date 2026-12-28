import { Meter as BaseMeter } from "@base-ui/react/meter";
import { Progress as BaseProgress } from "@base-ui/react/progress";
import type { Tone } from "./state";

export interface MeterProps {
  /** From 0 to 1. */
  value: number;
  /** A limit that matters, from 0 to 1, drawn as a line across the bar. */
  limit?: number;
  tone?: Tone;
  /** What it is the level of. */
  label: string;
  /** The level in words, such as "61,400 of 240,000 litres". */
  words: string;
}

/** How full something is. */
export function Meter({ value, limit, tone = "neutral", label, words }: MeterProps) {
  return (
    <BaseMeter.Root
      value={value * 100}
      aria-label={label}
      getAriaValueText={() => words}
      className="ledger-meter"
      data-tone={tone}
    >
      <BaseMeter.Track className="ledger-meter-track">
        <BaseMeter.Indicator className="ledger-meter-fill" />
      </BaseMeter.Track>
      {limit !== undefined && (
        <i className="ledger-meter-limit" style={{ left: `${limit * 100}%` }} />
      )}
    </BaseMeter.Root>
  );
}

export interface ProgressProps {
  /** From 0 to 1, or null while nobody can say how long it takes. */
  value: number | null;
  label: string;
}

/** How far something has come that ends. */
export function Progress({ value, label }: ProgressProps) {
  return (
    <BaseProgress.Root
      value={value === null ? null : value * 100}
      aria-label={label}
      className="ledger-progress"
    >
      <BaseProgress.Track className="ledger-meter-track">
        <BaseProgress.Indicator className="ledger-meter-fill" />
      </BaseProgress.Track>
    </BaseProgress.Root>
  );
}
