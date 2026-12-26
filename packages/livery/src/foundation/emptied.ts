import { type FocusEvent, useState } from "react";
import { report } from "./report.ts";

interface Kept<Value> {
  readonly value?: Value | null | undefined;
  readonly clearable: boolean;
  // Loose, because the props say the same in two ways: see `Clearable` of the specification.
  readonly onValueChange?: ((value: never) => void) | undefined;
}

/**
 * For a control that is typed in, whose text a person can always take away. Only a `clearable` one
 * tells the project so. Otherwise the project keeps the value that it has, and when the person
 * leaves the empty control, that is shown again.
 */
export function useEmptied<Value>(
  component: string,
  { value: given, clearable, onValueChange }: Kept<Value>,
) {
  const [emptied, setEmptied] = useState(false);
  const [hadNothing, setHadNothing] = useState(given === null);
  if (given === null && !hadNothing) setHadNothing(true);
  const give = onValueChange as ((value: Value | null) => void) | undefined;
  return {
    /** What to show. `undefined` when the project does not keep it. */
    value: emptied && given !== undefined ? null : given,
    change: (next: Value | null) => {
      const isKept = next === null && !clearable;
      setEmptied(isKept);
      if (!isKept) give?.(next);
    },
    onBlur: ({ currentTarget, relatedTarget }: FocusEvent) => {
      if (!emptied || currentTarget.contains(relatedTarget)) return;
      setEmptied(false);
      if (hadNothing) {
        report(
          `${component} was emptied and shows its last value again. Write \`clearable\` if it may be empty.`,
        );
      }
    },
  };
}
