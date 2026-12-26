import { type FocusEvent, type RefObject, useEffect, useRef } from "react";

const controls = "a[href], button, input, select, textarea, [tabindex]";

const usable = (element: HTMLElement) =>
  element.tabIndex >= 0 && !element.matches(":disabled") && element.checkVisibility();

/** What the Tab key can go to in something, in the order of the document. */
export const controlsIn = (container: Element): HTMLElement[] =>
  [...container.querySelectorAll<HTMLElement>(controls)].filter(usable);

/**
 * For something that is one stop of the Tab key although a project has put controls into it: a table
 * with its cells, a tree with what can be done with each entry. These controls keep their own
 * `tabindex`. Instead, Tab first moves to the outermost one and lets the browser go on from there,
 * and a component that Tab comes into leads to where the person was.
 */
export function useOneStop(root: RefObject<HTMLElement | null>) {
  const leaving = useRef(false);
  const tabbed = useRef(false);

  useEffect(() => {
    const document = root.current?.ownerDocument;
    if (!document) return;
    const remember = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Tab") return;
      // The browser moves the focus at the end of this event.
      tabbed.current = true;
      setTimeout(() => {
        tabbed.current = false;
      });
    };
    document.addEventListener("keydown", remember, true);
    return () => document.removeEventListener("keydown", remember, true);
  }, [root]);

  return {
    /** Whether Tab has just brought the focus here from somewhere else. */
    cameIn({ relatedTarget }: FocusEvent): boolean {
      if (!tabbed.current || root.current?.contains(relatedTarget)) return false;
      tabbed.current = false;
      return true;
    },
    /** Goes on to the outermost control, from where the browser takes Tab out. */
    leave(backwards: boolean): void {
      const all = root.current ? controlsIn(root.current) : [];
      leaving.current = true;
      (backwards ? all[0] : all.at(-1))?.focus({ preventScroll: true });
      leaving.current = false;
    },
    /** Nothing in there has to do anything with a focus that is only passing through. */
    onFocusCapture(event: FocusEvent): void {
      if (leaving.current) event.stopPropagation();
    },
  };
}
