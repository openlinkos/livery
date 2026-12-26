import { type FocusEvent, useLayoutEffect, useRef } from "react";

const focusable = 'a[href], button:not([disabled]), input:not([disabled]), [tabindex="0"]';

/**
 * Sends the focus back to where it came from when the things in an element go away while they have
 * it. Without this it falls to the page, and a person with a keyboard starts again at the top.
 */
export function useFocusOrigin(present: boolean) {
  const inside = useRef(false);
  const origin = useRef<readonly HTMLElement[]>([]);

  useLayoutEffect(() => {
    if (present || !inside.current) return;
    inside.current = false;
    if (document.activeElement !== document.body) return;
    // A row that was deleted cannot take it. What it stood in can.
    const [nearest, ...others] = origin.current.filter((element) => element.isConnected);
    if (!nearest || nearest === document.body) return;
    const [first] = origin.current;
    if (nearest === first) nearest.focus();
    else {
      const target = [nearest, ...others]
        .filter((element) => element !== document.body && element !== document.documentElement)
        .map((element) => element.querySelector<HTMLElement>(focusable))
        .find(Boolean);
      target?.focus();
    }
  }, [present]);

  return {
    onFocus({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) {
      inside.current = true;
      if (!(relatedTarget instanceof HTMLElement) || currentTarget.contains(relatedTarget)) return;
      const line: HTMLElement[] = [];
      for (let at: HTMLElement | null = relatedTarget; at; at = at.parentElement) line.push(at);
      origin.current = line;
    },
    onBlur({ currentTarget, relatedTarget }: FocusEvent<HTMLElement>) {
      // Going away blurs too in some browsers, and then there is no next element.
      if (relatedTarget && !currentTarget.contains(relatedTarget)) inside.current = false;
    },
  };
}
