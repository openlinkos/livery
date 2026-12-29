import { ArrowDown, ArrowUp, ChevronRight, X } from "lucide-react";
import {
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { join } from "../lib/join";
import { language } from "../lib/language";
import { navigate } from "../lib/navigation";
import { IconButton } from "./button";
import { Checkbox } from "./choice";
import { Link } from "./link";

export interface Column<Row> {
  key: string;
  label: string;
  cell: (row: Row) => ReactNode;
  /** What the column is sorted by. Without it the column cannot be sorted. A null stands last. */
  sort?: (row: Row) => string | number | null;
  /** Numbers stand at the end of their column, under the end of its name. */
  align?: "end";
  /** Such as "120px" or "18%". The columns without one share what is left. A heartbeat needs 6 pixels for each bar. */
  width?: string;
  /** The width of the sheet from which the column is shown. The first column is always shown. */
  from?: "narrow" | "medium" | "wide";
  /**
   * On a phone a row has two lines: the name and what stands beside it, and under them the rest. A drawing gets a
   * `line` of its own, as wide as the row. A `Heartbeat` and a `Meter` have one without being asked. Without `phone`
   * a column stands `under` the name, whatever its `from` is. `hide` leaves it out, and is only for a value that is on
   * the page that the row opens or in what unfolds under it.
   */
  phone?: "beside" | "under" | "line" | "hide";
}

export interface Sorted {
  key: string;
  down?: boolean;
}

/**
 * The rows in the order in which the table shows them. A page that goes from one object to the next takes
 * its order from here, so that both agree. Words follow the alphabet of the language of the page.
 */
export function inOrder<Row>(rows: Row[], columns: Column<Row>[], sorted?: Sorted | null): Row[] {
  const sort = columns.find((column) => column.key === sorted?.key)?.sort;
  if (!sort) return rows;
  const way = sorted?.down ? -1 : 1;
  const { compare } = new Intl.Collator(language());
  return [...rows].sort((one, other) => {
    const [left, right] = [sort(one), sort(other)];
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return typeof left === "string"
      ? way * compare(left, String(right))
      : way * (left - Number(right));
  });
}

export interface TableProps<Row> {
  /** What the rows are, for a screen reader. */
  label: string;
  rows: Row[];
  rowId: (row: Row) => string;
  /** The first column holds the name of the row. */
  columns: Column<Row>[];
  /** What the rows are sorted by. Without `onSort` it is the first order, and the list goes on by itself. */
  sorted?: Sorted | null;
  /**
   * With this the page keeps the order, for example in the address. It is called with the next one when the
   * head of a column is pressed. Null is the order in which the rows were given.
   */
  onSort?: (sorted: { key: string; down: boolean } | null) => void;
  /** The place of the object that a row stands for. A press anywhere in the row goes there. */
  open?: (row: Row) => string | undefined;
  /**
   * What a press anywhere in a row without an address does, such as opening a dialog. Its `Name` gets `onOpen` too,
   * for the keyboard.
   */
  onOpen?: (row: Row) => void;
  /** The rest of a record that has no page of its own. It unfolds under the row. */
  unfold?: {
    label: (row: Row) => string;
    content: (row: Row) => ReactNode;
    /** With `onOpen` the page keeps which row is unfolded, for example in the address. */
    open?: string | null;
    onOpen?: (id: string | null) => void;
  };
  /** What can be done with one row, as icon buttons. They are faint until the row is pointed at. */
  actions?: (row: Row) => ReactNode;
  chosen?: {
    ids: string[];
    onChange: (ids: string[]) => void;
    allLabel: string;
    label: (row: Row) => string;
  };
}

export function Table<Row>({
  label,
  rows,
  rowId,
  columns,
  sorted,
  onSort,
  open,
  onOpen,
  unfold,
  actions,
  chosen,
}: TableProps<Row>) {
  const [own, setOwn] = useState<Sorted | null>(sorted ?? null);
  const order = onSort ? sorted : own;
  const [ownUnfolded, setOwnUnfolded] = useState<string | null>(null);
  const unfolded = unfold?.onOpen ? (unfold.open ?? null) : ownUnfolded;
  const table = useRef<HTMLTableElement>(null);
  // A row that an address unfolds can stand further down than the window reaches.
  useEffect(() => {
    if (unfolded)
      table.current?.querySelector("[data-unfolded]")?.scrollIntoView({ block: "nearest" });
  }, [unfolded]);
  const ordered = inOrder(rows, columns, order);
  const span = columns.length + (chosen ? 1 : 0) + (unfold ? 1 : 0) + (actions ? 1 : 0);

  const sortBy = (key: string) => {
    const next =
      order?.key !== key ? { key, down: false } : order.down ? null : { key, down: true };
    setOwn(next);
    onSort?.(next);
  };
  const tick = (id: string) =>
    chosen?.onChange(
      chosen.ids.includes(id) ? chosen.ids.filter((one) => one !== id) : [...chosen.ids, id],
    );

  const turn = (id: string) => {
    const next = unfolded === id ? null : id;
    setOwnUnfolded(next);
    unfold?.onOpen?.(next);
  };

  const press = (event: MouseEvent<HTMLElement>, row: Row) => {
    if ((event.target as Element).closest("a, button, input, label, [role='checkbox']")) return;
    if (window.getSelection()?.toString()) return;
    // A finger that comes down beside the tick means the tick.
    if ((event.target as Element).closest(".ledger-cell-tick")) return tick(rowId(row));
    if (unfold) return turn(rowId(row));
    const to = open?.(row);
    if (to !== undefined) return navigate(to);
    // A dialog gives the focus back to where it was, which is then the name of this row.
    event.currentTarget
      .querySelector<HTMLElement>("[data-ledger-step]")
      ?.focus({ preventScroll: true });
    onOpen?.(row);
  };

  const step = (event: KeyboardEvent<HTMLTableElement>) => {
    const way = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const from = (event.target as Element).closest<HTMLElement>("[data-ledger-step]");
    if (!way || !from) return;
    const all = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-ledger-step]")];
    event.preventDefault();
    all[all.indexOf(from) + way]?.focus();
  };

  const allChosen =
    chosen !== undefined && rows.length > 0 && rows.every((row) => chosen.ids.includes(rowId(row)));

  return (
    <div className="ledger-table">
      {/* The arrow keys go from the name of a row to the next. */}
      {/* biome-ignore lint/a11y/noRedundantRoles: a phone draws the rows as blocks, and the browser then forgets that they are a table. */}
      <table ref={table} role="table" aria-label={label} onKeyDown={step}>
        {/* A phone keeps the head as one line that is pushed sideways: the tick for all, and what sorts. */}
        {/* biome-ignore lint/a11y/noRedundantRoles: see above. */}
        <thead role="rowgroup">
          {/* biome-ignore lint/a11y/noRedundantRoles: see above. */}
          <tr role="row">
            {chosen && (
              <td className="ledger-cell-tick">
                <Checkbox
                  hideLabel
                  label={chosen.allLabel}
                  checked={allChosen}
                  partly={!allChosen && chosen.ids.length > 0}
                  onChange={(all) => chosen.onChange(all ? rows.map(rowId) : [])}
                />
              </td>
            )}
            {unfold && <td className="ledger-cell-unfold" />}
            {columns.map((column, index) => (
              <th
                key={column.key}
                scope="col"
                data-align={column.align}
                data-from={index ? column.from : undefined}
                style={{ "--column": column.width } as object}
                data-sorts={column.sort ? "" : undefined}
                aria-sort={
                  order?.key === column.key ? (order.down ? "descending" : "ascending") : undefined
                }
              >
                {column.sort ? (
                  <button
                    type="button"
                    className="ledger-sort"
                    onClick={() => sortBy(column.key)}
                    data-on={order?.key === column.key || undefined}
                  >
                    {column.label}
                    {order?.key === column.key && order.down ? (
                      <ArrowDown aria-hidden />
                    ) : (
                      <ArrowUp aria-hidden />
                    )}
                  </button>
                ) : (
                  column.label
                )}
              </th>
            ))}
            {actions && <td className="ledger-cell-actions" />}
          </tr>
        </thead>
        {/* biome-ignore lint/a11y/noRedundantRoles: see above. */}
        <tbody role="rowgroup">
          {ordered.map((row, index) => {
            const id = rowId(row);
            const isOpen = unfolded === id;
            return (
              <Fragment key={id}>
                {/* The name in the row is a link, and it does the same. */}
                <tr
                  // biome-ignore lint/a11y/noRedundantRoles: see above.
                  role="row"
                  data-opens={unfold || onOpen || open?.(row) ? "" : undefined}
                  data-chosen={chosen?.ids.includes(id) || undefined}
                  data-unfolded={isOpen || undefined}
                  style={{ "--turn": Math.min(index, 14) } as object}
                  onClick={(event) => press(event, row)}
                >
                  {chosen && (
                    // biome-ignore lint/a11y/noRedundantRoles: see above.
                    <td role="cell" className="ledger-cell-tick">
                      <Checkbox
                        hideLabel
                        label={chosen.label(row)}
                        checked={chosen.ids.includes(id)}
                        onChange={() => tick(id)}
                      />
                    </td>
                  )}
                  {unfold && (
                    // biome-ignore lint/a11y/noRedundantRoles: see above.
                    <td role="cell" className="ledger-cell-unfold">
                      <button
                        type="button"
                        className="ledger-icon-button"
                        data-ledger-step
                        aria-label={unfold.label(row)}
                        aria-expanded={isOpen}
                        onClick={() => turn(id)}
                      >
                        <ChevronRight className="ledger-icon" aria-hidden />
                      </button>
                    </td>
                  )}
                  {columns.map((column, place) => (
                    <td
                      key={column.key}
                      // biome-ignore lint/a11y/noRedundantRoles: see above.
                      role="cell"
                      data-first={place === 0 || undefined}
                      data-align={column.align}
                      data-from={place ? column.from : undefined}
                      data-phone={place ? (column.phone ?? "under") : undefined}
                      data-label={column.label}
                    >
                      {column.cell(row)}
                    </td>
                  ))}
                  {actions && (
                    // biome-ignore lint/a11y/noRedundantRoles: see above.
                    <td role="cell" className="ledger-cell-actions">
                      <span>{actions(row)}</span>
                    </td>
                  )}
                </tr>
                {unfold && isOpen && (
                  // biome-ignore lint/a11y/noRedundantRoles: see above.
                  <tr role="row" className="ledger-row-detail">
                    {/* biome-ignore lint/a11y/noRedundantRoles: see above. */}
                    <td role="cell" colSpan={span}>
                      <div>{unfold.content(row)}</div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export interface NameProps {
  name: string;
  /** The place of the object. */
  to?: string;
  /** What a press on the name does, for an object without a place of its own. The name is then a button. */
  onOpen?: () => void;
  mark?: ReactNode;
  /** Its state, right after its name. */
  state?: ReactNode;
  /** One line under the name that tells it from another with the same name. */
  note?: ReactNode;
  /** The name is a code and is read letter by letter. */
  code?: boolean;
}

/** The first cell of a row: what it is, its name, how it stands, and a line that tells it from others. */
export function Name({ name, to, onOpen, mark, state, note, code }: NameProps) {
  const words = (
    <span data-ledger-name className="ledger-name-words">
      {name}
    </span>
  );
  return (
    <span className="ledger-name" data-code={code || undefined}>
      {mark}
      <span className="ledger-name-copy">
        <span className="ledger-name-line">
          {to ? (
            <Link to={to} data-ledger-step className="ledger-name-link">
              {words}
            </Link>
          ) : onOpen ? (
            <button type="button" data-ledger-step className="ledger-name-link" onClick={onOpen}>
              {words}
            </button>
          ) : (
            words
          )}
          {state}
        </span>
        {note && <small>{note}</small>}
      </span>
    </span>
  );
}

export interface BulkBarProps {
  /** How many rows are ticked. Without one there is no bar. */
  count: number;
  /** The whole phrase, such as "3 selected". Where the number stands in it is a matter of the language. */
  words: (count: number) => string;
  clearLabel: string;
  onClear: () => void;
  children: ReactNode;
}

/** What can be done with the ticked rows. It floats over the end of the list, so that a tick moves nothing. */
export function BulkBar({ count, words, clearLabel, onClear, children }: BulkBarProps) {
  if (count === 0) return null;
  return (
    <div className="ledger-bulk" role="toolbar" aria-label={words(count)}>
      <span className="ledger-digits">{words(count)}</span>
      {children}
      <IconButton label={clearLabel} icon={X} onClick={onClear} />
    </div>
  );
}

export interface PaginationProps {
  /** The words, such as "1–50 of 1,284". */
  words: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious?: () => void;
  onNext?: () => void;
  className?: string;
}

/** For a list that is too long to be sent at once. A list that fits has none. */
export function Pagination({
  words,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  className,
}: PaginationProps) {
  return (
    <nav className={join("ledger-pages-row", className)} aria-label={words}>
      <span className="ledger-digits">{words}</span>
      <IconButton
        edged
        label={previousLabel}
        icon={ChevronRight}
        className="ledger-flip"
        disabled={!onPrevious}
        onClick={onPrevious}
      />
      <IconButton edged label={nextLabel} icon={ChevronRight} disabled={!onNext} onClick={onNext} />
    </nav>
  );
}
