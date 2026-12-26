import type { ReactNode } from "react";

interface ColumnsProps {
  /** What the table lists, for those who do not see it. */
  readonly label: string;
  readonly heads: readonly { readonly name: string; readonly shown?: ReactNode }[];
  readonly rows: readonly (readonly ReactNode[])[];
}

/**
 * Text in columns, which wraps: nothing in it is to be sorted or picked. On a phone three columns are
 * more than there is room for, so each row becomes a block with the names of the columns in it.
 */
export function Columns({ label, heads, rows }: ColumnsProps) {
  const isMany = heads.length > 2;
  return (
    // It moves sideways in itself where that is not enough, and the keyboard has to reach it for that.
    // biome-ignore lint/a11y/noNoninteractiveTabindex: see above.
    <section className="sideways" aria-label={label} tabIndex={0}>
      <table className={isMany ? "blocks" : undefined}>
        <thead>
          <tr>
            {heads.map(({ name, shown }, column) => (
              <th key={column} scope="col">
                {shown ?? name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, row) => (
            <tr key={row}>
              {cells.map((cell, column) =>
                isMany && column > 0 ? (
                  <td key={column} data-head={heads[column]?.name}>
                    {cell !== "" && <div>{cell}</div>}
                  </td>
                ) : (
                  <td key={column}>{cell}</td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
