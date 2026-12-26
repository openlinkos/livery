import type { ReactNode } from "react";

export interface FactsProps {
  /** Three to six. The value is read first, and its name stands over it. */
  facts: { name: string; value: ReactNode }[];
  /** One under the other with the name at the side, for a narrow plane. */
  stacked?: boolean;
}

/** Names and values of one matter. */
export function Facts({ facts, stacked }: FactsProps) {
  return (
    <dl className="docket-facts" data-stacked={stacked || undefined}>
      {facts.map((fact) => (
        <div key={fact.name}>
          <dt>{fact.name}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}
