import { useState } from "react";

export interface BandProps {
  /** One bar for each day or hour. `share` from 0 to 1 is how much of it there was. */
  bars: { id: string | number; share: number; words: string }[];
  label: string;
  /** Names under the bars, at the bar where they begin. */
  ticks: { at: number; label: string }[];
  /** The bar of today. */
  now?: { at: number; label: string };
}

/**
 * A long stretch of time in bars of one height, shaded by how much there was of something. It is the
 * heartbeat for an amount: a year of daylight, a month of use.
 */
export function Band({ bars, label, ticks, now }: BandProps) {
  const [at, setAt] = useState<number | null>(null);
  const current = at === null ? undefined : bars[at];
  const place = (index: number) => `${((index + 0.5) / bars.length) * 100}%`;
  return (
    <div className="ledger-band">
      <div
        className="ledger-band-bars"
        role="img"
        aria-label={label}
        onPointerLeave={() => setAt(null)}
      >
        {bars.map((bar, index) => (
          <span
            key={bar.id}
            style={{ "--share": `${Math.round(bar.share * 100)}%` } as object}
            data-at={at === index || undefined}
            onPointerEnter={() => setAt(index)}
          />
        ))}
      </div>
      {now && (
        <span className="ledger-band-now" style={{ left: place(now.at) }}>
          {now.label}
        </span>
      )}
      {current && at !== null && (
        <span
          className="ledger-tip ledger-beat-tip"
          data-side={
            at > bars.length * 0.75 ? "end" : at < bars.length * 0.25 ? "start" : undefined
          }
          style={{ left: place(at) }}
        >
          {current.words}
        </span>
      )}
      <div className="ledger-band-ticks" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick.label} style={{ left: `${(tick.at / bars.length) * 100}%` }}>
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
