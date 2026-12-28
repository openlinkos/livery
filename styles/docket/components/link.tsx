import type { ReactNode } from "react";
import { hrefOf, press } from "../lib/route";

export interface LinkProps {
  /** A place in the application, or a whole address with its protocol for one outside. */
  to: string;
  /** Without the underline, for a name that is known as a link by its place. */
  plain?: boolean;
  className?: string;
  /** `_blank` for a page that is read beside this one. */
  target?: "_blank";
  children: ReactNode;
  /** The present place, for a link of the navigation. */
  "aria-current"?: "page" | "true";
  /** Read in place of the words. */
  "aria-label"?: string;
}

/** Goes to another address. The browser opens it in a new window when it is asked to. */
export function Link({ to, plain, className, children, ...rest }: LinkProps) {
  return (
    <a
      {...rest}
      href={hrefOf(to)}
      className={className ?? (plain ? undefined : "docket-link")}
      onClick={(event) => press(event, to)}
    >
      {children}
    </a>
  );
}
