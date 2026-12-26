import {
  type ColumnDef,
  createSortedRowModel,
  rowSortingFeature,
  type SortingState,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronRight, X } from "lucide-react";
import {
  Fragment,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useMemo,
  useState,
} from "react";
import { join } from "../lib/join";
import { navigate } from "../lib/navigation";
import { IconButton } from "./button";
import { Checkbox } from "./choice";
import { Link } from "./link";

const features = tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel() });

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
  /** On a phone a row has two lines: the name and what stands beside it, and under them the rest. */
  phone?: "beside" | "under" | "hide";
}

export interface TableProps<Row> {
  /** What the rows are, for a screen reader. */
  label: string;
  rows: Row[];
  rowId: (row: Row) => string;
  /** The first column holds the name of the row. */
  columns: Column<Row>[];
  /** What the rows are sorted by. Without `onSort` it is the first order, and the list goes on by itself. */
  sorted?: { key: string; down?: boolean } | null;
  /**
   * With this the page keeps the order, for example in the address. It is called with the next one when the
   * head of a column is pressed. Null is the order in which the rows were given.
   */
  onSort?: (sorted: { key: string; down: boolean } | null) => void;
  /** The place of the object that a row stands for. A press anywhere in the row goes there. */
  open?: (row: Row) => string;
  /** The rest of a record that has no page of its own. It unfolds under the row. */
  unfold?: { label: (row: Row) => string; content: (row: Row) => ReactNode };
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
  unfold,
  actions,
  chosen,
}: TableProps<Row>) {
  const given: SortingState = sorted ? [{ id: sorted.key, desc: sorted.down ?? false }] : [];
  const [own, setOwn] = useState(given);
  const sorting = onSort ? given : own;
  const [unfolded, setUnfolded] = useState<string | null>(null);
  const definitions = useMemo<ColumnDef<typeof features, Row & object>[]>(
    () =>
      columns.map((column) => ({
        id: column.key,
        accessorFn: (row) => column.sort?.(row) ?? undefined,
        enableSorting: Boolean(column.sort),
        sortUndefined: "last",
        sortFn: (one, other, id) => {
          const [left, right] = [one.getValue(id), other.getValue(id)] as (string | number)[];
          return typeof left === "string"
            ? left.localeCompare(String(right))
            : (left as number) - (right as number);
        },
      })),
    [columns],
  );
  const table = useTable({
    features,
    columns: definitions,
    data: rows as (Row & object)[],
    getRowId: (row) => rowId(row),
    state: { sorting },
  });
  const ordered = table.getSortedRowModel().rows.map((row) => row.original as Row);
  const order = sorting[0];
  const span = columns.length + (chosen ? 1 : 0) + (unfold ? 1 : 0) + (actions ? 1 : 0);

  const sortBy = (key: string) => {
    const next = order?.id !== key ? { key, down: false } : order.desc ? null : { key, down: true };
    setOwn(next ? [{ id: next.key, desc: next.down }] : []);
    onSort?.(next);
  };

  const press = (event: MouseEvent, row: Row) => {
    if ((event.target as Element).closest("a, button, input, label, [role='checkbox']")) return;
    if (window.getSelection()?.toString()) return;
    if (unfold) setUnfolded((now) => (now === rowId(row) ? null : rowId(row)));
    else if (open) navigate(open(row));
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
      <table role="table" aria-label={label} onKeyDown={step}>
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
                style={{ width: column.width }}
                aria-sort={
                  order?.id === column.key ? (order.desc ? "descending" : "ascending") : undefined
                }
              >
                {column.sort ? (
                  <button
                    type="button"
                    className="ledger-sort"
                    onClick={() => sortBy(column.key)}
                    data-on={order?.id === column.key || undefined}
                  >
                    {column.label}
                    {order?.id === column.key && order.desc ? (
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
                  data-opens={open || unfold ? "" : undefined}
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
                        onChange={(on) =>
                          chosen.onChange(
                            on ? [...chosen.ids, id] : chosen.ids.filter((one) => one !== id),
                          )
                        }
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
                        onClick={() => setUnfolded(isOpen ? null : id)}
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
  mark?: ReactNode;
  /** Its state, right after its name. */
  state?: ReactNode;
  /** One line under the name that tells it from another with the same name. */
  note?: ReactNode;
  /** The name is a code and is read letter by letter. */
  code?: boolean;
}

/** The first cell of a row: what it is, its name, how it stands, and a line that tells it from others. */
export function Name({ name, to, mark, state, note, code }: NameProps) {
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
  count: number;
  words: string;
  clearLabel: string;
  onClear: () => void;
  children: ReactNode;
}

/** What can be done with the ticked rows. It floats over the end of the list, so that a tick moves nothing. */
export function BulkBar({ count, words, clearLabel, onClear, children }: BulkBarProps) {
  if (count === 0) return null;
  return (
    <div className="ledger-bulk" role="toolbar" aria-label={words}>
      <span className="ledger-digits">
        {count} {words}
      </span>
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
