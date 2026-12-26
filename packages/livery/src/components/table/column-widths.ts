import { type RefObject, useLayoutEffect, useState } from "react";

/**
 * The browser fits the columns to the rows that are drawn. When only those in view are drawn, the
 * columns would jump while a person scrolls. So the first widths are kept, until the room, the fonts
 * or `reason` change.
 */
export function useColumnWidths(
  grid: RefObject<HTMLTableElement | null>,
  enabled: boolean,
  reason: string,
): readonly number[] | undefined {
  const [kept, setKept] = useState<{ readonly reason: string; readonly widths: number[] }>();
  const widths = enabled && kept?.reason === reason ? kept.widths : undefined;

  useLayoutEffect(() => {
    const cells = grid.current?.tHead?.rows[0]?.cells;
    if (!enabled || widths || !cells) return;
    setKept({ reason, widths: [...cells].map((cell) => cell.getBoundingClientRect().width) });
  }, [grid, enabled, widths, reason]);

  useLayoutEffect(() => {
    const box = grid.current?.parentElement;
    if (!enabled || !box) return;
    let room = box.clientWidth;
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === room) return;
      room = box.clientWidth;
      setKept(undefined);
    });
    observer.observe(box);
    const again = () => setKept(undefined);
    document.fonts.addEventListener("loadingdone", again);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", again);
    };
  }, [grid, enabled]);

  return widths;
}
