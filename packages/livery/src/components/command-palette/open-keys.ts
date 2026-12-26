import { useEffect } from "react";
import { isPressed } from "../../foundation/index.ts";

/**
 * Opens and closes the palette from anywhere on the page. What stands under the focus comes first:
 * a terminal or an editor that uses these keys itself keeps them. A dialog that waits for an answer
 * is not covered by the palette.
 */
export function useOpenKeys(open: boolean, onOpen: (open: boolean) => void): void {
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || !isPressed(event, "mod+k")) return;
      if (!open && document.querySelector('[data-family="dialog"]')) return;
      event.preventDefault();
      onOpen(!open);
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [open, onOpen]);
}
