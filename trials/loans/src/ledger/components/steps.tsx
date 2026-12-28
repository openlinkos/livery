import type { ReactNode } from "react";

export interface Step {
  key: string;
  label: string;
  /** When it came to this step. The steps still to come have none. */
  time?: ReactNode;
}

export interface StepsProps {
  /** What goes this way, for a screen reader. */
  label: string;
  /** All steps in their order, also the ones to come. */
  steps: Step[];
  /** The key of the step at which it stands. */
  current: string;
}

/**
 * The way of one thing from its first step to its last: what is behind it, where it stands, and what is to
 * come. It is drawn with the bars of the heartbeat, one for each step.
 */
export function Steps({ label, steps, current }: StepsProps) {
  const at = steps.findIndex((step) => step.key === current);
  return (
    <ol className="ledger-steps" aria-label={label}>
      {steps.map((step, index) => (
        <li
          key={step.key}
          data-step={index < at ? "done" : index === at ? "now" : "next"}
          aria-current={index === at ? "step" : undefined}
          style={{ "--turn": index } as object}
        >
          <i aria-hidden="true" />
          <strong>{step.label}</strong>
          {step.time && <time>{step.time}</time>}
        </li>
      ))}
    </ol>
  );
}
