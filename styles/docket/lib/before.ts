import { useState } from "react";

/** The value before the present one, for a plane that covers what was there. */
export function useBefore<Value>(value: Value): Value {
  const [kept, setKept] = useState({ now: value, before: value });
  if (kept.now === value) return kept.before;
  setKept({ now: value, before: kept.now });
  return kept.now;
}
