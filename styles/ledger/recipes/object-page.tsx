import type { ReactNode } from "react";
import { BackLink, type Fact, Facts } from "../components/record";

export interface ObjectPageProps {
  /** The list it belongs to. */
  back: { to: string; label: string };
  mark?: ReactNode;
  name: string;
  state?: ReactNode;
  /** The code or the address by which people know it, right under the name. */
  code?: ReactNode;
  /** What does not change often, in one line. */
  facts?: Fact[];
  /** What can be done with it. The main action first, if there is one, and a menu for the rest at the end. */
  actions?: ReactNode;
  /** Panels, the one that says how it stands first. */
  children: ReactNode;
}

/** One object: what it is and how it stands at the head, and under it one panel for each question about it. */
export function ObjectPage({
  back,
  mark,
  name,
  state,
  code,
  facts,
  actions,
  children,
}: ObjectPageProps) {
  return (
    <article className="ledger-object">
      <BackLink to={back.to}>{back.label}</BackLink>
      <header className="ledger-object-head">
        {mark}
        <div className="ledger-object-copy">
          <div>
            <h1 data-ledger-name>{name}</h1>
            {state}
          </div>
          {code && <p>{code}</p>}
        </div>
        {actions && <div className="ledger-object-actions">{actions}</div>}
      </header>
      {facts && <Facts line facts={facts} />}
      {children}
    </article>
  );
}
