import { type RefCallback, useCallback, useState } from "react";

/** What is on its way stands beside its place, and can stand beyond the end of what holds it. */
const onItsWay = ":is([data-entering], [data-moving])";

/**
 * Whether there is more in an element than it shows, along a line of text or down the page. The
 * first value is its ref.
 */
export function useOverflowing(axis: "inline" | "block" | "either") {
  const [overflowing, setOverflowing] = useState(false);
  const ref: RefCallback<HTMLElement> = useCallback(
    (element: HTMLElement) => {
      const measure = () => {
        const wide = element.scrollWidth > element.clientWidth + 1;
        const high = element.scrollHeight > element.clientHeight + 1;
        const over = (axis !== "block" && wide) || (axis !== "inline" && high);
        // It is measured again when all have arrived.
        if (over && element.querySelector(onItsWay)) return;
        setOverflowing(over);
      };
      const ways = new MutationObserver(() => {
        if (!element.querySelector(onItsWay)) measure();
      });
      ways.observe(element, { subtree: true, attributeFilter: ["data-entering", "data-moving"] });
      // The content can grow while the element stays as it is.
      const sizes = new ResizeObserver(measure);
      const content = new MutationObserver(watch);
      function watch() {
        sizes.disconnect();
        sizes.observe(element);
        for (const child of element.children) sizes.observe(child);
        content.disconnect();
        // Text that stands directly in it has no size of its own to watch.
        const subtree = element.childElementCount === 0;
        content.observe(element, { childList: true, characterData: subtree, subtree });
        measure();
      }
      watch();
      return () => {
        ways.disconnect();
        sizes.disconnect();
        content.disconnect();
      };
    },
    [axis],
  );
  return [ref, overflowing] as const;
}
