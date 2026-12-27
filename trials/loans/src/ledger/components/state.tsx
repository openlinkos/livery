import { join } from "../lib/join";

/** The five states that a colour can say. The word beside it says which one it is. */
export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

export interface StateProps {
  tone: Tone;
  /** The state in a word. */
  label: string;
  /** Only the dot, at the name of a thing. The word is read aloud and shown when the dot is pointed at. */
  dot?: boolean;
  /** Something is under way now, and the dot is lit. */
  live?: boolean;
  className?: string;
}

/** A state: a dot in its colour and a word in ink. Only a fault is written in its colour. */
export function State({ tone, label, dot, live, className }: StateProps) {
  return (
    <span
      className={join("ledger-state", className)}
      data-tone={tone}
      data-dot={dot || undefined}
      data-live={live || undefined}
      title={dot ? label : undefined}
    >
      <span className={dot ? "ledger-unseen" : undefined}>{label}</span>
    </span>
  );
}
