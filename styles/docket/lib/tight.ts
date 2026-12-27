import { type RefObject, useLayoutEffect, useRef } from "react";

/** With fewer pixels than this a name that does not fit into one line breaks after every word. */
const nameRoom = 112;

/**
 * Marks a table with `data-tight` where its columns have no room beside each other. What fits depends on the
 * words in it, so it is measured and not taken from the width of the window.
 */
export function useTight(): RefObject<HTMLTableElement | null> {
  const ref = useRef<HTMLTableElement>(null);
  const fit = useRef(() => {
    const table = ref.current;
    if (!table) return;
    delete table.dataset.tight;
    const needed = table.offsetWidth;
    const name = table.querySelector<HTMLElement>("tbody th");
    const room = name?.offsetWidth ?? 0;
    table.dataset.whole = "";
    const whole = name?.offsetWidth ?? 0;
    delete table.dataset.whole;
    // With a fixed layout a table is as wide as it was told to be, whatever is in it.
    table.style.tableLayout = "fixed";
    const given = table.offsetWidth;
    table.style.tableLayout = "";
    if (needed > given + 1 || room < Math.min(whole, nameRoom)) table.dataset.tight = "";
  });
  // Other lines may need another width.
  useLayoutEffect(() => fit.current());
  useLayoutEffect(() => {
    const place = ref.current?.parentElement;
    if (!place) return;
    let last = place.clientWidth;
    const observer = new ResizeObserver(() => {
      if (place.clientWidth === last) return;
      last = place.clientWidth;
      fit.current();
    });
    observer.observe(place);
    void document.fonts?.ready.then(() => fit.current());
    return () => observer.disconnect();
  }, []);
  return ref;
}
