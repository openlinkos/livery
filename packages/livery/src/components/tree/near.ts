import { type RefObject, useEffect, useState } from "react";

/** Tells once when an element comes into view, or close to it. Gives what ends that. */
export type Watch = (element: Element, tell: () => void) => () => void;

/** One observer for all entries of a tree, which comes with the first one that needs it. */
export function useWatch(): Watch {
  const [watch] = useState((): Watch => {
    const waiting = new Map<Element, () => void>();
    let observer: IntersectionObserver | undefined;
    const forget = (element: Element) => {
      waiting.delete(element);
      observer?.unobserve(element);
    };
    const look: IntersectionObserverCallback = (seen) => {
      for (const { isIntersecting, target } of seen) {
        if (!isIntersecting) continue;
        waiting.get(target)?.();
        forget(target);
      }
    };
    // As much again above and below, in the window and in what the tree scrolls in.
    const margin = "100% 0px";
    const options = { rootMargin: margin, scrollMargin: margin };
    return (element, tell) => {
      if (typeof IntersectionObserver === "undefined") {
        tell();
        return () => {};
      }
      observer ??= new IntersectionObserver(look, options);
      waiting.set(element, tell);
      observer.observe(element);
      return () => forget(element);
    };
  });
  return watch;
}

/** Whether an entry was close to the view already. It stays drawn after that. */
export function useNear(entry: RefObject<Element | null>, watch: Watch, atOnce: boolean): boolean {
  const [near, setNear] = useState(atOnce);
  useEffect(() => {
    if (near || !entry.current) return;
    return watch(entry.current, () => setNear(true));
  }, [near, watch, entry]);
  return near || atOnce;
}
