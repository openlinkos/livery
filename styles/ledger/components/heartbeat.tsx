import { type KeyboardEvent, useEffect, useRef, useState } from "react";

/** How one stretch of time went. */
export type BeatTone = "fine" | "partly" | "wrong" | "paused" | "none";

export interface Beat {
  id: string | number;
  tone: BeatTone;
  /** What the tip says: when it was, and what came of it. */
  words: string;
}

export interface HeartbeatProps {
  /** The oldest first. The newest is at the right. Each needs 6 pixels, and where there is less room the oldest are left out. */
  beats: Beat[];
  /** The whole in a sentence, such as "Last 48 hours: 2 without readings". */
  label: string;
  /** On the page of an object it is taller and as wide as the panel. */
  large?: boolean;
  /** The first and the last time, written under it. */
  ends?: [string, string];
}

const thinnest = 3;
const gap = 3;

/**
 * The last stretches of time as bars of one height, one for each. Height would say "how much", and what
 * is asked here is "was it all right": the colour answers that. It shows as many as there is room for.
 */
export function Heartbeat({ beats, label, large, ends }: HeartbeatProps) {
  const box = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(beats.length);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const row = box.current;
    if (!row) return;
    const size = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      setFits(Math.max(1, Math.min(beats.length, Math.floor((width + gap) / (thinnest + gap)))));
    });
    size.observe(row);
    return () => size.disconnect();
  }, [beats.length]);

  const shown = beats.slice(-fits);
  const step = (event: KeyboardEvent) => {
    const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!way) return;
    event.preventDefault();
    setAt((now) =>
      Math.max(0, Math.min(shown.length - 1, now === null ? shown.length - 1 : now + way)),
    );
  };
  const current = at === null ? undefined : shown[at];
  return (
    <div className="ledger-heartbeat" data-large={large || undefined}>
      {/* It is drawn with elements that answer to the pointer. */}
      <div
        ref={box}
        className="ledger-beats"
        role="img"
        aria-label={label}
        // In a row of a list it is no stop of the Tab key, because the page of the object has the same one.
        // The arrow keys go from bar to bar.
        tabIndex={large ? 0 : undefined}
        onKeyDown={step}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
      >
        {shown.map((beat, index) => (
          <span
            key={beat.id}
            className="ledger-beat"
            data-tone={beat.tone}
            data-near={at === null ? undefined : Math.min(3, Math.abs(at - index))}
            onPointerEnter={() => setAt(index)}
          />
        ))}
      </div>
      {current && at !== null && (
        <span
          className="ledger-tip ledger-beat-tip"
          role="status"
          data-side={
            at > shown.length * 0.75 ? "end" : at < shown.length * 0.25 ? "start" : undefined
          }
          style={{ left: `${((at + 0.5) / shown.length) * 100}%` }}
        >
          {current.words}
        </span>
      )}
      {ends && (
        <span className="ledger-beat-ends">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </span>
      )}
    </div>
  );
}
