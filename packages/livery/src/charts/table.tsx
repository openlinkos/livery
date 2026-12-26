import { partAttributes } from "@openlinkos/livery-spec/runtime";
import { type UIEvent, useState } from "react";
import { Link } from "../components/link/Link.tsx";
import type { ChartDefinition } from "./frame.tsx";

export interface TableContent {
  /** The heads. The first column names the rows. */
  readonly columns: readonly {
    readonly id: string;
    readonly label: string;
    /** It holds figures and not words. */
    readonly numeric?: boolean;
  }[];
  /** How many rows there are. They are written when they are shown, as there can be thousands. */
  readonly length: number;
  readonly row: (index: number) => {
    readonly id: string;
    readonly cells: readonly string[];
    /** Where the name of the row leads. */
    readonly href?: string | undefined;
  };
}

/** Rows that are added whenever a person comes to the end. */
const portion = 100;

/** The values of a chart as text. It holds its height and scrolls, with the focus on it. */
export function ChartTable({
  definition,
  label,
  content: { columns, length, row },
}: {
  readonly definition: ChartDefinition;
  readonly label: string;
  readonly content: TableContent;
}) {
  const [shown, setShown] = useState(portion);
  const more = ({ currentTarget }: UIEvent<HTMLElement>) => {
    const { scrollTop, clientHeight, scrollHeight } = currentTarget;
    if (scrollTop + 2 * clientHeight > scrollHeight && shown < length) {
      setShown(shown + portion);
    }
  };
  return (
    <section
      {...partAttributes(definition, "table")}
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls, so the keyboard has to reach it
      tabIndex={0}
      onScroll={more}
    >
      <table aria-rowcount={length + 1}>
        <thead>
          <tr aria-rowindex={1}>
            {columns.map(({ id, label: head, numeric }) => (
              <th key={id} {...partAttributes(definition, "column", { numeric })} scope="col">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: Math.min(length, shown) }, (_, index) => {
            const { id, cells, href } = row(index);
            const [name, ...others] = cells;
            return (
              <tr key={id} {...partAttributes(definition, "row")} aria-rowindex={index + 2}>
                <th {...partAttributes(definition, "cell")} scope="row">
                  {href === undefined ? name : <Link href={href}>{name}</Link>}
                </th>
                {others.map((cell, index) => {
                  const column = columns[index + 1];
                  return (
                    <td
                      key={column?.id}
                      {...partAttributes(definition, "cell", { numeric: column?.numeric })}
                    >
                      {cell}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
