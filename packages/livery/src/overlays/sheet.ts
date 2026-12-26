import { useRef, useState } from "react";
import { useControllable } from "../foundation/index.ts";

interface SheetProps {
  readonly open?: boolean | undefined;
  readonly defaultOpen: boolean;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
  readonly changed: boolean;
}

/** Whether a dialog or drawer is open, and the question before it closes over something entered. */
export function useSheet({ open, defaultOpen, onOpenChange, changed }: SheetProps) {
  const [shown, change] = useControllable(open, defaultOpen, onOpenChange);
  const [asking, setAsking] = useState(false);
  /** Set by the content: whether something was entered into a form in it. */
  const entered = useRef<() => boolean>(undefined);
  // The project can close it while the question is there. The question is then settled.
  if (asking && !shown) setAsking(false);
  return {
    shown,
    asking,
    setAsking,
    entered,
    /** A person wants to open or close it. */
    request(next: boolean, details?: { cancel(): void }) {
      if (!next && (changed || entered.current?.())) {
        details?.cancel();
        setAsking(true);
      } else change(next);
    },
    discard() {
      setAsking(false);
      change(false);
    },
  };
}
