import { type RefObject, useEffect } from "react";

const surfaces = "[data-family=overlay], [data-family=dialog], [role=dialog]";

/**
 * For a bar that stays at the edge while the page scrolls under it: what gets the focus is moved
 * out from behind it. The browser counts such a thing as visible and leaves it there.
 */
export function useNothingBehind(root: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    // On every render, because the bar may have come or grown over what a person is typing in.
    uncover(root.current, document.activeElement);
  });
  useEffect(() => {
    const onFocus = ({ target }: FocusEvent) => uncover(root.current, target);
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, [root]);
}

function uncover(bar: HTMLElement | null, focused: unknown): void {
  if (!bar || !(focused instanceof HTMLElement) || bar.contains(focused)) return;
  // What stands above the page covers the bar, and not the other way round.
  if (focused === document.body || focused.closest(surfaces) !== bar.closest(surfaces)) return;
  const edge = bar.getBoundingClientRect();
  const { top, bottom, left, right } = focused.getBoundingClientRect();
  const behind = bottom > edge.top && top < edge.bottom && right > edge.left && left < edge.right;
  if (behind) focused.scrollIntoView({ block: "center" });
}
