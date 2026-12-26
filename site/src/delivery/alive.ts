import { useCallback, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { handOver } from "./handover.ts";

const never = () => () => {};

/**
 * Whether the application has taken this part of the page over. It is false on the server, and in the
 * browser for the first render of what came as HTML: that one has to write what the HTML says.
 * Everything that only this device knows, such as its time zone, its clock or what it has kept, waits
 * for it.
 */
export const useAlive = (): boolean =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

/**
 * Stands beside a page, and says when React has taken over the HTML of it. In a layout effect, so that
 * nobody can press or write anything between this moment and `handOver`: a field may be as empty then
 * as the application thinks it is.
 */
export function Taken({ then }: { readonly then: () => void }): null {
  useLayoutEffect(then, []);
  return null;
}

/**
 * The same for the whole page, which came as HTML or did not. It turns as soon as React has taken
 * everything over, and what somebody has done until then is done now. Before that nothing above the
 * page may change, or React would throw its HTML away and make it anew.
 */
export function usePageAlive(isStill: boolean) {
  const [isAlive, setIsAlive] = useState(!isStill);
  useEffect(() => {
    if (isAlive) void handOver();
  }, [isAlive]);
  return [isAlive, useCallback(() => setIsAlive(true), [])] as const;
}
