import { type ComponentDefinition, partSelector } from "@openlinkos/livery-spec/runtime";
import { useLayoutEffect, useRef } from "react";
import { stillThere } from "../../foundation/index.ts";

/**
 * For something that is taken off a list by a button in it. When it leaves the page, the focus would
 * go with it; instead it goes to the button of its next neighbour, or of the one before. Returns a
 * function to call with the button when it is pressed.
 */
export function useFocusNext(definition: ComponentDefinition) {
  const pressed = useRef<Element | null>(null);
  const selector = partSelector(definition, "root");
  useLayoutEffect(
    // React runs this before it takes the element out, so its neighbours can still be found.
    () => () => {
      const leaving = pressed.current?.closest<HTMLElement>(selector);
      const next = leaving && neighbour(leaving, selector);
      if (!next) return;
      queueMicrotask(() => {
        const lost = document.activeElement === null || document.activeElement === document.body;
        if (lost && next.isConnected) next.focus();
      });
    },
    [selector],
  );
  return (button: Element | null) => {
    pressed.current = button;
  };
}

/** How far up a list can be: each entry often stands in an element of its own. */
const levels = 2;

function neighbour(element: HTMLElement, selector: string): HTMLElement | undefined {
  let list = element.parentElement;
  for (let level = 0; level < levels && list; level++, list = list.parentElement) {
    const all = stillThere(list.querySelectorAll<HTMLElement>(selector));
    const index = all.indexOf(element);
    for (const other of [...all.slice(index + 1), ...all.slice(0, index).reverse()]) {
      const button = other.querySelector<HTMLElement>("button:not(:disabled)");
      if (button) return button;
    }
  }
  return undefined;
}
