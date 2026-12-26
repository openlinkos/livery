import { type RefObject, useEffect } from "react";
import { isPressed } from "../../foundation/index.ts";

const takesText = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]';

/** Leads to the input when its keys are pressed anywhere on the page, with its text selected. */
export function useShortcut(
  keys: string | undefined,
  input: RefObject<HTMLInputElement | null>,
): void {
  useEffect(() => {
    if (!keys) return;
    const listen = (event: KeyboardEvent) => {
      const target = input.current;
      if (event.defaultPrevented || !isPressed(event, keys)) return;
      // A key that writes something writes it where a person is writing.
      const writes = !(event.metaKey || event.ctrlKey || event.altKey);
      if (writes && event.target instanceof Element && event.target.closest(takesText)) return;
      if (!target?.checkVisibility() || target.disabled) return;
      // Behind a dialog it is `inert` or hidden, and must not take the focus away from there.
      if (target.closest('[inert], [aria-hidden="true"]')) return;
      event.preventDefault();
      target.focus();
      target.select();
    };
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, [keys, input]);
}
