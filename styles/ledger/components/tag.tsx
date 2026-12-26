import type { ReactNode } from "react";

/** A word that belongs to a thing and is not its state, such as a certificate a person holds. */
export function Tag({ children }: { children: ReactNode }) {
  return <span className="ledger-tag">{children}</span>;
}

export function Tags({ children }: { children: ReactNode }) {
  return <span className="ledger-tags">{children}</span>;
}
