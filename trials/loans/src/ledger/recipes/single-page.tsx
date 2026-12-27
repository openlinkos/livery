import type { ReactNode } from "react";

export interface SinglePageProps {
  title: string;
  /** Right after the title: when it was read, or how it stands. */
  state?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

/** A page about the only thing of its kind, such as the weather. It has the head of a list and the panels of an object. */
export function SinglePage({ title, state, actions, children }: SinglePageProps) {
  return (
    <div>
      <header className="ledger-page-head">
        <h1>{title}</h1>
        {state}
        {actions && <div className="ledger-page-tools">{actions}</div>}
      </header>
      <div className="ledger-page-body">{children}</div>
    </div>
  );
}
