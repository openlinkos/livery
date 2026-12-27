import type { CSSProperties, ReactNode } from "react";
import type { Tone } from "../lib/tone";

export interface StepsProps {
  /** What goes this way, for a screen reader. */
  label: string;
  /** All steps in their order, also the ones to come. `at` says when a step was reached. */
  steps: { key: string; label: string; at?: ReactNode }[];
  /** The key of the step at which the matter stands. */
  current: string;
  /** How the matter stands at that step. */
  tone: Tone;
}

/**
 * The way of one matter from its first step to its last. Each step is a plane, and the one at which the
 * matter stands is the plane of its state and the widest. What is behind it and what is to come have
 * different tones.
 */
export function Steps({ label, steps, current, tone }: StepsProps) {
  const here = steps.findIndex((step) => step.key === current);
  return (
    <ol className="docket-steps" aria-label={label}>
      {steps.map((step, place) => (
        <li
          key={step.key}
          data-step={place < here ? "done" : place === here ? "here" : "ahead"}
          data-plane={place === here ? "state" : undefined}
          data-tone={place === here ? tone : undefined}
          aria-current={place === here ? "step" : undefined}
          style={{ "--turn": place } as CSSProperties}
        >
          <b>{step.label}</b>
          {step.at && <time>{step.at}</time>}
        </li>
      ))}
    </ol>
  );
}
