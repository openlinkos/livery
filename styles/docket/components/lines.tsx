import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import { Fragment, type MouseEvent, type ReactNode, useEffect, useId, useState } from "react";
import { navigate } from "../lib/route";
import { useTight } from "../lib/tight";
import { IconButton } from "./button";
import { Link } from "./link";

export interface LinesProps {
  /** What the lines are, for a screen reader. */
  label: string;
  /** The names of the columns. The first one is that of the names. */
  columns: string[];
  rows: {
    key: string;
    name: string;
    /** The address that the name leads to. A press anywhere in the line goes there as well. */
    to?: string;
    /** What a press anywhere in a line without an address does, such as opening a dialog. */
    onOpen?: () => void;
    /** Under the name. */
    note?: ReactNode;
    /** Before the name, such as a person or a mark. */
    lead?: ReactNode;
    /** One for each column after the first. The last one stands at the end. */
    cells: ReactNode[];
    /** The rest of a line, which a button before its name unfolds under it. `label` names the button. */
    more?: { label: string; content: ReactNode };
  }[];
  /** The last line: what the columns come to. One for each column, the word for it first. */
  total?: ReactNode[];
  /** The names of the columns are only read aloud, when the title of the plane says what the values are. */
  hideColumns?: boolean;
  /** The keys of the lines that are unfolded, when the page keeps them, for example in the address. */
  unfolded?: string[];
  onUnfold?: (keys: string[]) => void;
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

/**
 * A few things inside a matter, such as its instruments. They are read, and not taken one after another. Where
 * the columns have no room beside each other, the values of a line stand under its name, each with the name of
 * its column.
 */
export function Lines({
  label,
  columns,
  rows,
  total,
  hideColumns,
  unfolded: given,
  onUnfold,
  sort,
}: LinesProps) {
  const [own, setOwn] = useState<string[]>([]);
  const unfolded = given ?? own;
  const id = useId();
  const table = useTight();
  // The line that an address unfolds can stand further down than the window reaches.
  const last = given?.at(-1);
  useEffect(() => {
    const place = rows.findIndex((row) => row.key === last);
    if (last !== undefined && place >= 0)
      document.getElementById(`${id}-${place}`)?.scrollIntoView({ block: "nearest" });
  }, [last]);
  const fold = (key: string) => {
    const next = unfolded.includes(key)
      ? unfolded.filter((other) => other !== key)
      : [...unfolded, key];
    setOwn(next);
    onUnfold?.(next);
  };
  const press = (event: MouseEvent<HTMLElement>, { to, onOpen }: LinesProps["rows"][number]) => {
    if ((event.target as Element).closest("a, button, input, label")) return;
    if (window.getSelection()?.toString()) return;
    if (to !== undefined) return navigate(to);
    // A dialog gives the focus back to where it was, which is then the name of this line.
    event.currentTarget
      .querySelector<HTMLElement>(".docket-opener")
      ?.focus({ preventScroll: true });
    onOpen?.();
  };
  const turn = (column: string) => {
    if (!sort) return;
    if (sort.order?.column !== column) sort.onOrder({ column, down: false });
    else sort.onOrder(sort.order.down ? null : { column, down: true });
  };
  return (
    // biome-ignore lint/a11y/noRedundantRoles: as blocks the lines would no longer be read as a table everywhere
    <table ref={table} role="table" className="docket-lines" aria-label={label}>
      <thead
        className={hideColumns ? "docket-unseen" : undefined}
        data-sorts={sort ? true : undefined}
      >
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
        {rows.map((row, place) => {
          const { to, onOpen, more } = row;
          const opens = to !== undefined || onOpen !== undefined;
          const isOpen = more !== undefined && unfolded.includes(row.key);
          return (
            <Fragment key={row.key}>
              {/* The name in the first cell does the same for the keyboard. */}
              <tr
                data-opens={opens || undefined}
                onClick={opens ? (event) => press(event, row) : undefined}
              >
                <th scope="row">
                  <span>
                    {more && (
                      <IconButton
                        small
                        quiet
                        icon={isOpen ? CaretUpIcon : CaretDownIcon}
                        label={more.label}
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? `${id}-${place}` : undefined}
                        onClick={() => fold(row.key)}
                      />
                    )}
                    {row.lead}
                    <span>
                      {to ? (
                        <Link to={to} plain>
                          {row.name}
                        </Link>
                      ) : onOpen ? (
                        <button type="button" className="docket-opener" onClick={onOpen}>
                          {row.name}
                        </button>
                      ) : (
                        row.name
                      )}
                      {row.note && <small>{row.note}</small>}
                    </span>
                  </span>
                </th>
                {row.cells.map((cell, index) => (
                  // A cell is known by its column.
                  <td
                    key={columns[index + 1]}
                    data-column={hideColumns ? undefined : columns[index + 1]}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
              {isOpen && (
                <tr id={`${id}-${place}`} className="docket-lines-more">
                  <td colSpan={columns.length}>
                    <div>{more.content}</div>
                  </td>
                </tr>
              )}
            </Fragment>
          );
        })}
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
                <td key={columns[index]} data-column={hideColumns ? undefined : columns[index]}>
                  {value}
                </td>
              ),
            )}
          </tr>
        </tfoot>
      )}
    </table>
  );
}
