import { constants } from "@openlinkos/livery-spec/runtime";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Whether the window is narrower than a breakpoint. A server does not know and says no. Until the
 * page has come alive, the style sheet has to do what follows from it.
 */
export function useNarrowerThan(breakpoint: keyof typeof constants.breakpoints): boolean {
  const query = `(width < ${constants.breakpoints[breakpoint].value})`;
  const subscribe = useCallback(
    (changed: () => void) => {
      const list = matchMedia(query);
      list.addEventListener("change", changed);
      return () => list.removeEventListener("change", changed);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(query).matches,
    () => false,
  );
}
