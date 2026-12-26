import { useEffect, useState } from "react";
import { useClock } from "../foundation/index.ts";

/**
 * The time, and again whenever something else has to be shown for the moment. `until` says in how
 * many milliseconds that is.
 */
export function useNow(instant: number, until: (now: number) => number): number {
  const clock = useClock();
  const [seen, setSeen] = useState(() => ({ instant, now: clock.read() }));
  let { now } = seen;
  // Another moment may be shown long after the last time that anything changed.
  if (seen.instant !== instant) {
    now = clock.read();
    setSeen({ instant, now });
  }
  const wait = until(now);
  useEffect(() => {
    if (clock.stands) return;
    // On the full second, so that all moments on a page that change in it do so together.
    const due = Math.ceil((now + wait) / 1000) * 1000;
    const update = () => setSeen({ instant, now: Date.now() });
    const timer = setTimeout(update, Math.max(0, due - Date.now()));
    return () => clearTimeout(timer);
  }, [instant, now, wait, clock.stands]);
  return clock.stands ? clock.read() : now;
}
