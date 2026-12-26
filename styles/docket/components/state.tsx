import type { ReactNode } from "react";
import type { Tone } from "../lib/tone";

export interface StateProps {
  tone: Tone;
  /** The state in a word. */
  children: ReactNode;
}

/** How a thing stands, in a line of a table or a text. Where there is room, a slab says it. */
export function State({ tone, children }: StateProps) {
  return (
    <span className="docket-state" data-plane="state" data-tone={tone}>
      {children}
    </span>
  );
}
