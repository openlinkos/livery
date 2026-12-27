import { useEffect, useRef, useState } from "react";
import { along } from "../lib/along";
import { evenly, usePoint } from "../lib/point";

/** How one stretch of time went. `away` is a change of this project: the object was lent, and that was in order. */
export type BeatTone = "fine" | "partly" | "wrong" | "paused" | "away" | "none";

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
  /** All bars are shown. Without it they come closer, and the oldest are left out where even that is too little. */
  whole?: boolean;
  /** The first and the last time, written under it. */
  ends?: [string, string];
}

const thinnest = 3;
const gap = 3;
/** The thinnest bar and what is between two, wide at first, and closer for a time that has no room otherwise. */
const steps = [
  { bar: thinnest, gap },
  { bar: 2, gap: 2 },
  { bar: 2, gap: 1 },
];

/**
 * The last stretches of time as bars of one height, one for each. Height would say "how much", and what
 * is asked here is "was it all right": the colour answers that. It shows as many as there is room for.
 */
export function Heartbeat({ beats, label, large, whole, ends }: HeartbeatProps) {
  const box = useRef<HTMLDivElement>(null);
  const [{ fits, between }, setRoom] = useState({ fits: beats.length, between: gap });
  useEffect(() => {
    const row = box.current;
    if (!row) return;
    const size = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width ?? 0;
      const all = steps.find((one) => (width + one.gap) / (one.bar + one.gap) >= beats.length);
      setRoom({
        fits: all ? beats.length : Math.max(1, Math.floor((width + gap) / (thinnest + gap))),
        between: all?.gap ?? gap,
      });
    });
    size.observe(row);
    return () => size.disconnect();
  }, [beats.length]);

  const shown = beats.slice(-fits);
  const [at, setAt, pointing] = usePoint(evenly(shown.length));
  const current = at === null ? undefined : shown[at];
  return (
    <div
      className="ledger-heartbeat"
      data-large={large || undefined}
      data-between={between}
      style={whole ? { minWidth: beats.length * (thinnest + gap) - gap } : undefined}
    >
      {/* It is drawn with elements that answer to the pointer. In a row of a list it is no stop of the Tab
          key, because the page of the object has the same one, and there the arrow keys go along it. */}
      <div
        ref={box}
        className="ledger-beats"
        {...(large
          ? along({
              label,
              count: shown.length,
              at,
              words: (index) => shown[index]?.words ?? "",
              onMove: setAt,
            })
          : { role: "img", "aria-label": label })}
        {...pointing}
      >
        {shown.map((beat, index) => (
          <span
            key={beat.id}
            className="ledger-beat"
            data-tone={beat.tone}
            data-near={at === null ? undefined : Math.min(3, Math.abs(at - index))}
          />
        ))}
      </div>
      {current && at !== null && (
        <span
          className="ledger-tip ledger-beat-tip"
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
