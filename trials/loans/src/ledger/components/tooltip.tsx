import { Tooltip as Base } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

export interface TooltipProps {
  words: ReactNode;
  side?: "top" | "bottom" | "left" | "right";
  /** One element that can have the focus. */
  children: ReactElement;
}

/** The name of a thing without words, or the whole of a text that is cut short. Never the only place of a fact. */
export function Tooltip({ words, side = "bottom", children }: TooltipProps) {
  return (
    <Base.Root>
      <Base.Trigger render={children} delay={420} />
      <Base.Portal>
        <Base.Positioner side={side} sideOffset={6} className="ledger-layer">
          <Base.Popup className="ledger-tooltip">{words}</Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
