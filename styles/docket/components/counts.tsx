import type { Tone } from "../lib/tone";

export interface CountsProps {
  /** One for each state, in the order in which they need somebody. A state without things is left out. */
  counts: { key: string; label: string; count: number; tone: Tone }[];
  /** The one that is shown alone. */
  only?: string | null;
  /** Called with a state when it is pressed, and with null when it is shown alone already. */
  onOnly?: (key: string | null) => void;
  /** What is counted, for a screen reader. */
  label: string;
}

/** How many things are in each state, as planes whose width is their share. */
export function Counts({ counts, only = null, onOnly, label }: CountsProps) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset is for what is filled in.
    <div className="docket-counts" role="group" aria-label={label}>
      {counts
        .filter((one) => one.count > 0)
        .map((one) => (
          <button
            key={one.key}
            type="button"
            data-plane="state"
            data-tone={one.tone}
            aria-pressed={onOnly ? only === one.key : undefined}
            disabled={!onOnly}
            style={{ flexGrow: one.count }}
            onClick={() => onOnly?.(only === one.key ? null : one.key)}
          >
            <b>{one.count}</b> <span>{one.label}</span>
          </button>
        ))}
    </div>
  );
}
