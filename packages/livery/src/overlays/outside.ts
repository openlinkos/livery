import { type RefObject, useEffect, useRef } from "react";

/** What stands above the page. Focus in it says nothing about the place on the page. */
const surfaces =
  "[data-family=overlay], [data-family=dialog], [role=dialog], [role=menu], [data-base-ui-focus-guard]";

/**
 * What had the focus last on the page, while a surface is open beside it. The person has often
 * moved on from what opened the surface, and wants to go back to where they were.
 */
export function useLastOutside(root: RefObject<HTMLElement | null>, shown: boolean) {
  const last = useRef<HTMLElement>(undefined);
  useEffect(() => {
    if (!shown) return;
    last.current = undefined;
    const note = ({ target }: FocusEvent) => {
      if (!(target instanceof HTMLElement) || root.current?.contains(target)) return;
      if (!target.closest(surfaces)) last.current = target;
    };
    document.addEventListener("focusin", note);
    return () => document.removeEventListener("focusin", note);
  }, [root, shown]);
  return last;
}
