import { type RefObject, useEffect, useRef } from "react";

/**
 * Calls `leave` when something outside of an element is pressed. A mouse leaves a drawing and what it read is
 * gone. A finger leaves it with every tap, so what it read stays until it presses something else.
 */
export function useElsewhere(
  element: RefObject<Element | null>,
  isRead: boolean,
  leave: () => void,
) {
  const last = useRef(leave);
  last.current = leave;
  useEffect(() => {
    if (!isRead) return;
    const press = (event: PointerEvent) => {
      if (!element.current?.contains(event.target as Node)) last.current();
    };
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [element, isRead]);
}

/** The part of a drawing at a point, where all of its `count` parts are equally wide. */
export function partAt(event: { currentTarget: Element; clientX: number }, count: number) {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  return Math.max(0, Math.min(count - 1, Math.floor(((event.clientX - left) / width) * count)));
}
