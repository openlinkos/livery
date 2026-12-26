import type { ReactNode } from "react";
import type { Tone } from "../lib/tone";

export interface CalloutProps {
  /** Why it is said. */
  tone: Tone;
  title: string;
  /** A button that does something about it. */
  action?: ReactNode;
  /** What follows from it, and what to do. */
  children?: ReactNode;
}

/** Something to know about the page it stands on, on the plane of its state. */
export function Callout({ tone, title, action, children }: CalloutProps) {
  return (
    <aside className="docket-callout" data-plane="state" data-tone={tone}>
      <div>
        <b>{title}</b>
        {children && <p>{children}</p>}
      </div>
      {action}
    </aside>
  );
}
