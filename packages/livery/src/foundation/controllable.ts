import { useState } from "react";

/** What the project gets. A list is a new one that it may keep and change. */
type Given<Value> = Value extends readonly (infer Entry)[] ? Entry[] : Value;

/**
 * A value that the project keeps, or that the component keeps when the project does not: `value`,
 * `defaultValue` and `onValueChange`. Only for components without a Base UI part that does it.
 *
 * `undefined` is the only value that means "left out". `null` is kept: nothing is chosen.
 */
export function useControllable<Value>(
  value: Value | undefined,
  defaultValue: Value,
  onChange: ((value: Given<Value>) => void) | undefined,
): readonly [Value, (value: Value) => void] {
  const [own, setOwn] = useState(defaultValue);
  const change = (next: Value) => {
    if (value === undefined) setOwn(next);
    onChange?.((Array.isArray(next) ? [...next] : next) as Given<Value>);
  };
  return [value === undefined ? own : value, change];
}
