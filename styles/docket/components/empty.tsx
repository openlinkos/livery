import type { Icon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { Tone } from "../lib/tone";

export interface EmptyProps {
  /** The sign of what will be here. It is drawn as large as the plane. */
  icon: Icon;
  /** Says that nothing is here. */
  title: string;
  /** Why, and what will be here. */
  children?: ReactNode;
  /** Set it when something went wrong. The plane is then that of the state. */
  tone?: Tone;
  /** What can be done about it here. The way to add the first thing is in the foot. */
  action?: ReactNode;
  /** There is nothing else on the page, and the title is that of the page. */
  whole?: boolean;
}

/** A plane that says that nothing is here, and why. */
export function Empty({ icon: Sign, title, children, tone, action, whole }: EmptyProps) {
  const Title = whole ? "h1" : "h2";
  return (
    <section
      className="docket-empty"
      data-plane={tone && "state"}
      data-tone={tone}
      role={tone ? "alert" : undefined}
    >
      <Sign weight="fill" className="docket-empty-sign" aria-hidden />
      <Title>{title}</Title>
      {children && <p>{children}</p>}
      {action}
    </section>
  );
}
