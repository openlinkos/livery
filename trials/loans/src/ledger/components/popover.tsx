import { Popover as Base } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";
import { join } from "../lib/join";

export interface PopoverProps {
  trigger: ReactElement;
  /** What the panel is, for a screen reader. */
  label: string;
  align?: "start" | "center" | "end";
  className?: string;
  children: ReactNode;
}

/** A few settings of what lies under it, such as the filters of a list. */
export function Popover({ trigger, label, align = "end", className, children }: PopoverProps) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner align={align} sideOffset={6} className="ledger-layer">
          <Base.Popup aria-label={label} className={join("ledger-popover", className)}>
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
