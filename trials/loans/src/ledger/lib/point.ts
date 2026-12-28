import { type PointerEvent, useEffect, useRef, useState } from "react";

/**
 * Which value of a drawing is read. A mouse reads what it is over. A finger reads what it taps or is drawn
 * along, and because it leaves the drawing with every tap, that value stays until something else is pressed.
 * `indexAt` gives the value at a distance from the left edge of a drawing of that width.
 */
export function usePoint(indexAt: (x: number, width: number) => number) {
  const [at, setAt] = useState<number | null>(null);
  const drawing = useRef<Element | null>(null);
  const isRead = at !== null;
  useEffect(() => {
    if (!isRead) return;
    const press = (event: globalThis.PointerEvent) => {
      if (!drawing.current?.contains(event.target as Node)) setAt(null);
    };
    document.addEventListener("pointerdown", press);
    return () => document.removeEventListener("pointerdown", press);
  }, [isRead]);
  const read = (event: { currentTarget: Element; clientX: number }) => {
    drawing.current = event.currentTarget;
    const { left, width } = event.currentTarget.getBoundingClientRect();
    setAt(indexAt(event.clientX - left, width));
  };
  const pointing = {
    onPointerMove: read,
    onClick: read,
    onPointerLeave: (event: PointerEvent) => {
      if (event.pointerType === "mouse") setAt(null);
    },
    // The finger scrolls the page.
    onPointerCancel: () => setAt(null),
  };
  return [at, setAt, pointing] as const;
}

/** The value at a distance from the left, where all of them are equally wide. */
export const evenly = (count: number) => (x: number, width: number) =>
  Math.max(0, Math.min(count - 1, Math.floor((x / width) * count)));
