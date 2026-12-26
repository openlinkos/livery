import { CaretLeftIcon } from "@phosphor-icons/react";
import { hrefOf, navigate } from "../lib/route";

export interface BackLinkProps {
  /** The list, as it was left. */
  to: string;
  /** The name of the list. */
  children: string;
  /** In place of going there, for a form that has to ask first. */
  onLeave?: () => void;
}

/** From a matter to its list. On a wide window the list is beside the matter, and this gives it the whole width again. */
export function BackLink({ to, children, onLeave }: BackLinkProps) {
  return (
    <a
      href={hrefOf(to)}
      className="docket-button docket-back"
      data-kind="quiet"
      data-small
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (onLeave) onLeave();
        else navigate(to);
      }}
    >
      <CaretLeftIcon weight="bold" className="docket-icon" aria-hidden />
      <span>{children}</span>
    </a>
  );
}
