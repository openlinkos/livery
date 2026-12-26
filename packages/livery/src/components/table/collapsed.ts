import { type RefObject, useLayoutEffect, useState } from "react";

/** With this much room a table stays one, and what does not fit scrolls under the first column. */
const enough = 40;

/**
 * Whether the columns need more room than there is, in a place too narrow to scroll sideways in.
 * How much they need can only be measured while they are columns. So it is kept for the time when
 * there is that much room again, or when they are other columns: another `reason`.
 */
export function useCollapsed(box: RefObject<HTMLElement | null>, reason: string): boolean {
  const [needed, setNeeded] = useState<{ readonly reason: string; readonly width: number }>();
  const width = needed?.reason === reason ? needed.width : undefined;

  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const measure = () => {
      const room = element.clientWidth;
      const { fontSize } = getComputedStyle(element.ownerDocument.documentElement);
      // The style sheet asks the same of the frame, which has nothing at its sides.
      const isWide = room >= enough * Number.parseFloat(fontSize);
      if (width !== undefined) {
        if (isWide || room >= width) setNeeded(undefined);
      } else if (!isWide && element.scrollWidth > room + 1) {
        setNeeded({ reason, width: element.scrollWidth });
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    return () => observer.disconnect();
  }, [box, reason, width]);

  return width !== undefined;
}
