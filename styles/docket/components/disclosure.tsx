import { Collapsible } from "@base-ui/react/collapsible";
import { CaretDownIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

export interface DisclosureProps {
  /** What is inside. */
  title: string;
  /** Beside the title, such as how many there are. */
  with?: ReactNode;
  /** Open from the beginning. */
  open?: boolean;
  children: ReactNode;
}

/** A part that is closed until somebody asks for it. */
export function Disclosure({ title, with: beside, open, children }: DisclosureProps) {
  return (
    <Collapsible.Root defaultOpen={open} className="docket-disclosure">
      <Collapsible.Trigger className="docket-disclosure-head">
        <span>
          {title}
          {beside !== undefined && <small>{beside}</small>}
        </span>
        <i className="docket-button" data-small data-sign aria-hidden>
          <CaretDownIcon weight="fill" className="docket-icon" />
        </i>
      </Collapsible.Trigger>
      <Collapsible.Panel className="docket-disclosure-inside">
        <div>{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}
