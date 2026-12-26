import { Popover as Base } from "@base-ui/react/popover";
import type { ReactElement, ReactNode } from "react";

export interface PopoverProps {
  /** The button that opens it. */
  trigger: ReactElement;
  /** What it is, for a screen reader. */
  label: string;
  /** The side of the button at which it begins. */
  align?: "start" | "center" | "end";
  children: ReactNode;
}

/** A few settings or facts that a button opens beside itself. */
export function Popover({ trigger, label, align = "end", children }: PopoverProps) {
  return (
    <Base.Root>
      <Base.Trigger render={trigger} />
      <Base.Portal>
        <Base.Positioner align={align} sideOffset={8} className="docket-layer">
          <Base.Popup aria-label={label} className="docket-popover" data-plane="over">
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}
