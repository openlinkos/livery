import type { Tone } from "../lib/tone";

export interface CountsProps {
  /** One for each state, in the order in which they need somebody. One without things is a narrow plane with a zero. */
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
      {counts.map((one) => (
        <button
          key={one.key}
          type="button"
          data-plane={one.count > 0 ? "state" : undefined}
          data-tone={one.count > 0 ? one.tone : undefined}
          aria-pressed={onOnly ? only === one.key : undefined}
          // With nothing in it there is nothing to show alone. Pressed already, it leads back to all.
          disabled={!onOnly || (one.count === 0 && only !== one.key)}
          style={{ flexGrow: one.count }}
          onClick={() => onOnly?.(only === one.key ? null : one.key)}
        >
          <b>{one.count}</b> <span>{one.label}</span>
        </button>
      ))}
    </div>
  );
}
