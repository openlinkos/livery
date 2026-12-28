import { go, href } from "@openlinkos/livery-example";
import type { ReactNode } from "react";

/** Goes to another address. What does something at the place where it stands is a button. */
export function Link({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a
      href={href(to)}
      onClick={(event) => {
        event.preventDefault();
        go(to);
      }}
    >
      {children}
    </a>
  );
}
