import { useMemo } from "react";
import { useLivery } from "./provider.tsx";

interface Clock {
  /** What time it is, in milliseconds. */
  readonly read: () => number;
  /** That it is the moment of the provider, which does not go on. */
  readonly stands: boolean;
}

/**
 * The clock of the computer, or the `now` of the provider. Components read no other. Only the mark on
 * the current day of a calendar comes from React Aria, which has its own.
 */
export function useClock(): Clock {
  const { now } = useLivery();
  return useMemo(() => ({ read: () => now ?? Date.now(), stands: now !== undefined }), [now]);
}
