import { Tooltip as Base } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

export interface TooltipProps {
  words: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  /** One element that can have the focus. */
  children: ReactElement;
}

/** The name of something without words, or a text that is cut short. It is never the only place of a fact. */
export function Tooltip({ words, side = "top", children }: TooltipProps) {
  return (
    <Base.Root>
      <Base.Trigger render={children} delay={450} />
      <Base.Portal>
        <Base.Positioner side={side} sideOffset={8} className="docket-layer">
          <Base.Popup className="docket-tooltip" data-plane="over">
            {words}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

export interface TooltipOverProps {
  words: ReactNode;
  /** The place on the window that the words belong to. */
  place: () => DOMRect;
  /** Escape was pressed. */
  onClose: () => void;
}

/**
 * The words of one part of a drawing, such as a column, over that part. The drawing says when they are there,
 * because a finger points at nothing before it presses.
 */
export function TooltipOver({ words, place, onClose }: TooltipOverProps) {
  return (
    <Base.Root open onOpenChange={(open) => !open && onClose()}>
      <Base.Portal>
        <Base.Positioner
          side="top"
          sideOffset={8}
          className="docket-layer"
          anchor={{ getBoundingClientRect: place }}
        >
          <Base.Popup className="docket-tooltip" data-plane="over">
            {words}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
