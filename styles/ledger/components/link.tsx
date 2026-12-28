import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { hrefOf, isOutside, navigate } from "../lib/navigation";

export interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  /** A place in the application, or a whole address with its protocol for one outside. */
  to: string;
  children?: ReactNode;
}

/** A real link: it opens in a new tab when the person or `target` asks for that, and moves the page otherwise. */
export function Link({ to, onClick, ...rest }: LinkProps) {
  const isForBrowser =
    isOutside(to) || rest.download !== undefined || (rest.target ?? "_self") !== "_self";
  const press = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (isForBrowser || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate(to);
  };
  return <a {...rest} href={hrefOf(to)} onClick={press} />;
}
