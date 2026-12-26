import { useEffect, useState } from "react";

interface Wish {
  readonly isWanted: boolean;
  /** At once. Otherwise when the page has been drawn and the browser has time for it. */
  readonly isUrgent: boolean;
  readonly onFailure?: () => void;
}

/** What has been fetched, by what fetches it. The next component that asks has it from the start. */
const loaded = new WeakMap<() => Promise<unknown>, unknown>();

/**
 * A component that is fetched when it is wanted, because most pages never show it. `undefined` until
 * it is there.
 */
export function useLater<Component>(
  load: () => Promise<Component>,
  { isWanted, isUrgent, onFailure }: Wish,
): Component | undefined {
  const [component, setComponent] = useState(() => loaded.get(load) as Component | undefined);
  useEffect(() => {
    if (!isWanted || component) return;
    let isGone = false;
    const start = () => {
      load().then(
        (found) => {
          loaded.set(load, found);
          if (!isGone) setComponent(() => found);
        },
        // The browser says why.
        () => onFailure?.(),
      );
    };
    const stop = isUrgent ? start() : whenIdle(start);
    return () => {
      isGone = true;
      stop?.();
    };
  }, [load, isWanted, isUrgent, onFailure, component]);
  return component;
}

/** Waits for the next picture, and then until there is nothing to do. Returns what ends the wait. */
function whenIdle(then: () => void): () => void {
  let stop = () => {};
  const frame = requestAnimationFrame(() => {
    // Safari has no way to ask.
    if (typeof requestIdleCallback === "undefined") {
      const waiting = setTimeout(then, 200);
      stop = () => clearTimeout(waiting);
    } else {
      const waiting = requestIdleCallback(then);
      stop = () => cancelIdleCallback(waiting);
    }
  });
  return () => {
    cancelAnimationFrame(frame);
    stop();
  };
}
