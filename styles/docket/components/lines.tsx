import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { Link } from "./link";

export interface LinesProps {
  /** What the lines are, for a screen reader. */
  label: string;
  /** The names of the columns. The first one is that of the names. */
  columns: string[];
  rows: {
    key: string;
    name: string;
    /** The address that the name leads to. */
    to?: string;
    /** Under the name. */
    note?: ReactNode;
    /** Before the name, such as a person or a mark. */
    lead?: ReactNode;
    /** One for each column after the first. The last one stands at the end. */
    cells: ReactNode[];
  }[];
  /** The last line: what the columns come to. One for each column, the word for it first. */
  total?: ReactNode[];
  /** The names of the columns are only read aloud, when the title of the plane says what the values are. */
  hideColumns?: boolean;
  /**
   * The columns that the lines can be put in order by, the present order, and what a press on the name of such
   * a column does. The page gives the lines in their order.
   */
  sort?: {
    by: string[];
    order: { column: string; down: boolean } | null;
    onOrder: (order: { column: string; down: boolean } | null) => void;
  };
}

/** A few things inside a matter, such as its instruments. They are read, and not taken one after another. */
export function Lines({ label, columns, rows, total, hideColumns, sort }: LinesProps) {
  const turn = (column: string) => {
    if (!sort) return;
    if (sort.order?.column !== column) sort.onOrder({ column, down: false });
    else sort.onOrder(sort.order.down ? null : { column, down: true });
  };
  return (
    <table className="docket-lines" aria-label={label}>
      <thead className={hideColumns ? "docket-unseen" : undefined}>
        <tr>
          {columns.map((column) => {
            const way = sort?.order?.column === column ? sort.order.down : null;
            const Sign = way ? CaretDownIcon : CaretUpIcon;
            return (
              <th
                key={column}
                scope="col"
                aria-sort={way === null ? undefined : way ? "descending" : "ascending"}
              >
                {sort?.by.includes(column) ? (
                  <button type="button" onClick={() => turn(column)}>
                    {column}
                    {way !== null && <Sign weight="fill" className="docket-icon" aria-hidden />}
                  </button>
                ) : (
                  column
                )}
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.key}>
            <th scope="row">
              <span>
                {row.lead}
                <span>
                  {row.to ? (
                    <Link to={row.to} plain>
                      {row.name}
                    </Link>
                  ) : (
                    row.name
                  )}
                  {row.note && <small>{row.note}</small>}
                </span>
              </span>
            </th>
            {row.cells.map((cell, index) => (
              // A cell is known by its column.
              <td key={columns[index + 1]}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
      {total && (
        <tfoot>
          <tr>
            {total.map((value, index) =>
              index === 0 ? (
                <th key={columns[index]} scope="row">
                  {value}
                </th>
              ) : (
                <td key={columns[index]}>{value}</td>
              ),
            )}
          </tr>
        </tfoot>
      )}
    </table>
  );
}
