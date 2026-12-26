import type { ReactNode } from "react";
import { useBefore } from "../lib/before";
import { join } from "../lib/join";
import type { Tone } from "../lib/tone";

export interface SlabProps {
  /** How the thing stands. It decides the plane. */
  tone: Tone;
  /** The state in a word. It is always there, because the plane alone does not say it to everybody. */
  word: ReactNode;
  /** Since when, how many, or how long still. */
  with?: ReactNode;
  /** What stands at the other end of the first line, such as a code. */
  end?: ReactNode;
  className?: string;
  children?: ReactNode;
}

/**
 * The plane of a state. It is the head of a group in a list, and the head of a matter when one is open.
 * When the state changes, the new plane crosses the old one from the side of the answer.
 */
export function Slab({ tone, word, with: beside, end, className, children }: SlabProps) {
  const before = useBefore(tone);
  return (
    <div
      className={join("docket-slab", className)}
      data-plane="state"
      data-tone={before}
      data-docket-slab
    >
      <i key={tone} className="docket-slab-plane" data-tone={tone} aria-hidden />
      <p className="docket-slab-state">
        <b>{word}</b>
        {beside !== undefined && <span>{beside}</span>}
        {end !== undefined && <span className="docket-slab-end">{end}</span>}
      </p>
      {children}
    </div>
  );
}
