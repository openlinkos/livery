import type { FocusEvent, KeyboardEvent } from "react";

export interface Along {
  /** What the chart shows. */
  label: string;
  /** How many values stand side by side. */
  count: number;
  /** The value that is read now, or null when nobody reads one. */
  at: number | null;
  /** One value in words: when it was, and how much. */
  words: (index: number) => string;
  /** The person went to another value, or left the chart. */
  onMove: (index: number | null) => void;
  /** How many values an arrow key goes with Shift held down. */
  far?: number;
}

/**
 * Lets the arrow keys go along the values of a chart. The drawing is a slider and not an image, because
 * a screen reader reads nothing inside an image, and the values would stay unread.
 */
export function along({ label, count, at, words, onMove, far = 1 }: Along) {
  const last = Math.max(0, count - 1);
  const now = Math.min(at ?? last, last);
  return {
    role: "slider",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": last,
    "aria-valuenow": now,
    "aria-valuetext": words(now),
    onKeyDown: (event: KeyboardEvent) => {
      const by = event.shiftKey ? far : 1;
      const next = { ArrowLeft: now - by, ArrowRight: now + by, Home: 0, End: last }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      onMove(Math.max(0, Math.min(last, next)));
    },
    onFocus: (event: FocusEvent) => {
      if (at === null && event.currentTarget.matches(":focus-visible")) onMove(last);
    },
    onBlur: () => onMove(null),
  } as const;
}
