import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * A function that is the same at every render and does what the one of the last render does. For
 * handlers that go to many parts, which would all be drawn again for another function. Not for one
 * that is called while something is drawn.
 */
export function useSteady<Given extends readonly unknown[], Result>(
  act: (...given: Given) => Result,
): (...given: Given) => Result {
  const latest = useRef(act);
  useLayoutEffect(() => {
    latest.current = act;
  });
  return useCallback((...given: Given) => latest.current(...given), []);
}
