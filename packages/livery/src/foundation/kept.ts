import { useState } from "react";

/**
 * Keeps the value of the last render while the new one says the same, so that what is worked out
 * from it is not worked out again. For lists and records that a project writes in place.
 */
export function useKept<Value>(value: Value, same: (one: Value, other: Value) => boolean): Value {
  const [kept, keep] = useState(value);
  if (kept === value || same(kept, value)) return kept;
  keep(() => value);
  return value;
}
