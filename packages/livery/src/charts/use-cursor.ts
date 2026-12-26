import { type FocusEvent, type KeyboardEvent, type PointerEvent, useState } from "react";

interface CursorOptions<Key> {
  /** What can be read, in order. The keys stay the same when the figures are loaded again. */
  readonly keys: readonly Key[];
  /** The entry nearest to a place in the plot, given from 0 to 1 of its width and height. */
  readonly find: (x: number, y: number) => number | undefined;
  /** The entry for a key that is no longer there. */
  readonly nearest?: (key: Key) => number | undefined;
  /** When the entries take the focus themselves, and not the plot as a whole. */
  readonly stops?:
    | {
        /** The one that Tab goes to. */
        readonly first: number;
        readonly indexOf: (element: Element) => number | undefined;
        readonly focus: (index: number) => void;
      }
    | undefined;
}

export interface Cursor {
  /** What is being read, or undefined when nothing is. */
  readonly index: number | undefined;
  /** The place of the keyboard, also before it was there: the last entry, or the first stop. */
  readonly spoken: number;
  readonly close: () => void;
  readonly handlers: {
    readonly onKeyDown: (event: KeyboardEvent) => void;
    readonly onFocus: (event: { readonly target: Element }) => void;
    readonly onBlur: (event: FocusEvent) => void;
    readonly onPointerMove: (event: PointerEvent) => void;
    readonly onPointerDown: (event: PointerEvent) => void;
    readonly onPointerLeave: (event: PointerEvent) => void;
  };
}

/**
 * Reads a plot entry after entry. A pointer reads what it is nearest to, for as long as it is over
 * the plot. The keyboard goes through the entries like through the values of a slider, which is also
 * what assistive technology knows the plot as, unless the entries lead somewhere: then the same keys
 * take the focus from one to the other. A finger reads while it moves sideways, and what it
 * read stays until something else is touched.
 */
export function useCursor<Key>({ keys, find, nearest, stops }: CursorOptions<Key>): Cursor {
  // The place of the keyboard, and that of the pointer, which goes before it while it is there.
  const [focused, setFocused] = useState<{ readonly key: Key }>();
  const [pointed, setPointed] = useState<{ readonly key: Key }>();
  const [closed, setClosed] = useState(false);

  const last = keys.length - 1;
  const indexOf = (place: { readonly key: Key } | undefined) => {
    if (!place) return undefined;
    const index = keys.indexOf(place.key);
    return index >= 0 ? index : nearest?.(place.key);
  };
  const spoken = indexOf(focused) ?? stops?.first ?? last;
  const index = closed ? undefined : (indexOf(pointed) ?? indexOf(focused));

  const point = (event: PointerEvent) => {
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const found = find((event.clientX - left) / width, (event.clientY - top) / height);
    const key = found === undefined ? undefined : keys[found];
    setPointed(key === undefined ? undefined : { key });
    setClosed(false);
  };
  const move = (to: number) => {
    const key = keys[Math.min(last, Math.max(0, to))];
    if (key === undefined) return;
    setFocused({ key });
    setPointed(undefined);
    setClosed(false);
  };
  const leave = () => {
    setPointed(undefined);
    setClosed(false);
  };

  return {
    index,
    spoken,
    close: () => setClosed(true),
    handlers: {
      onKeyDown: (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const now = index ?? spoken;
        const page = Math.max(1, Math.round(keys.length / 10));
        const steps: Readonly<Record<string, number>> = {
          ArrowRight: now + 1,
          ArrowDown: now + 1,
          ArrowLeft: now - 1,
          ArrowUp: now - 1,
          PageDown: now + page,
          PageUp: now - page,
          Home: 0,
          End: last,
        };
        const to = steps[event.key];
        if (to === undefined) return;
        event.preventDefault();
        move(to);
        stops?.focus(Math.min(last, Math.max(0, to)));
      },
      // A press focuses as well, and says itself where it was.
      onFocus: ({ target }) => {
        if (target.matches(":focus-visible")) move(stops?.indexOf(target) ?? spoken);
      },
      onBlur: ({ currentTarget, relatedTarget }) => {
        if (currentTarget.contains(relatedTarget)) return;
        setFocused(undefined);
        leave();
      },
      onPointerMove: point,
      onPointerDown: point,
      onPointerLeave: ({ pointerType }) => {
        if (pointerType === "mouse") leave();
      },
    },
  };
}
