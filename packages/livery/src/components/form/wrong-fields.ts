import { field, partSelector } from "@openlinkos/livery-spec/runtime";
import { useCallback, useState } from "react";
import type { WrongField } from "../../foundation/index.ts";

/** The fields with an error, in the order of the page, and what they say it with. */
export function useWrongFields() {
  const [fields, setFields] = useState<readonly WrongField[]>([]);
  const note = useCallback((wrong: WrongField) => {
    setFields((others) => [...others, wrong].sort(byPlace));
    return () => setFields((others) => others.filter((other) => other !== wrong));
  }, []);
  return [fields, note] as const;
}

const byPlace = ({ element: one }: WrongField, { element: other }: WrongField) =>
  one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

const focusable = "input, textarea, select, button, a[href], [tabindex]";

/** Moves the focus to the control of a field: to the first thing in it that Tab would reach. */
export function focusControl({ element }: WrongField): void {
  const control = element.querySelector(partSelector(field, "control"));
  const candidates = [...(control?.querySelectorAll<HTMLElement>(focusable) ?? [])];
  candidates
    .find((candidate) => candidate.tabIndex >= 0 && !candidate.matches(":disabled, [aria-hidden]"))
    ?.focus();
}
