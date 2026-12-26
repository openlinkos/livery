import type { ReactNode } from "react";

export interface TagProps {
  /** A word that a person gave to the thing. */
  children: ReactNode;
}

export function Tag({ children }: TagProps) {
  return <span className="docket-tag">{children}</span>;
}
