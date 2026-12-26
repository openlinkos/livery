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
