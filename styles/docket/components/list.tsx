import { CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react";
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { join } from "../lib/join";
import { inRow, language, lettersOf } from "../lib/language";
import { useNarrow } from "../lib/media";
import { hrefOf, navigate, press as pressLink } from "../lib/route";
import { CloseSign } from "../lib/sign";
import type { Tone } from "../lib/tone";
import { Button, IconButton } from "./button";
import { Checkbox } from "./choice";
import { Link } from "./link";
import { Phrase } from "./phrase";

/** What puts the rows of a list together, and in which order the groups stand. */
export interface Group {
  key: string;
  /** The state in a word. */
  label: string;
  tone: Tone;
  /** What the rows of the group come to, such as "1,240 kg". It stands under the state, also while the group is folded. */
  sum?: ReactNode;
}

export interface Column<Row> {
  key: string;
  /** Read aloud, and shown over the list. */
  label: string;
  cell: (row: Row) => ReactNode;
  /** What the rows are put in order by, within their group. Without it the name cannot be pressed. */
  sort?: (row: Row) => string | number | null;
  /** Numbers stand at the end of their column. */
  end?: boolean;
  /** Such as "140px" or "22%". Without it the columns share what is left. Under 1101 pixels it is a fifth less. */
  width?: string;
  /** The window from which the column is there: 961 pixels, or 1281. The first one always is. */
  from?: "medium" | "wide";
  /**
   * Where it stands on a phone, which shows every column that does not say "no", whatever `from` is. "end" is the end
   * of the first line. "under" is a line of its own under the name, for a drawing or words that need no name. Without
   * `phone` it has such a line too, which begins with the label, so that no value is lost. "no" leaves it out, and is
   * only for a value that is on the page that the row opens.
   */
  phone?: "end" | "under" | "no";
}

export interface ListProps<Row> {
  /** What the rows are, for a screen reader. */
  label: string;
  rows: Row[];
  rowId: (row: Row) => string;
  /** In the order in which they need somebody. A group without rows is a thin strip that says so. */
  groups: Group[];
  groupOf: (row: Row) => string;
  /** The first column holds the name of the row. */
  columns: Column<Row>[];
  /** The address at which a row is open. A row with neither this nor `onOpen` is only read. */
  to?: (row: Row) => string | undefined;
  /**
   * What a press anywhere in a row without an address does, such as opening a dialog. Its `RowName` gets `onOpen`
   * too, for the keyboard.
   */
  onOpen?: (row: Row) => void;
  /** What the rows of each group are put in order by. Without `onSort` it is the first order, and the list goes on by itself. */
  sorted?: { key: string; down?: boolean } | null;
  /**
   * With this the page keeps the order, for example in the address. It is called with the next one when the
   * head of a column is pressed. Null is the order in which the rows were given.
   */
  onSort?: (sorted: { key: string; down: boolean } | null) => void;
  /** The one group that is shown. The others are folded to a strip with their count. */
  only?: string | null;
  /** Called with a group when its head is pressed, and with null when it is the only one already. */
  onOnly?: (group: string | null) => void;
  /** The rows that are ticked, for something that is done to several at once. */
  ticked?: {
    ids: string[];
    onChange: (ids: string[]) => void;
    label: (row: Row) => string;
    /** The name of the tick over the list, for all rows that are in view. */
    all: string;
  };
}

const steps = "a[href], .docket-opener";
/** The arrow keys go from the name of a row to the next. */
function step(event: KeyboardEvent<HTMLElement>) {
  const way = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  const from = (event.target as Element).closest<HTMLElement>(steps);
  if (!way || !from) return;
  event.preventDefault();
  const all = [...event.currentTarget.querySelectorAll<HTMLElement>(steps)];
  all[all.indexOf(from) + way]?.focus();
}

/**
 * The rows in the order of a column, for the list and for what goes through it beside an open matter. What has
 * no value stands last. Words follow the alphabet of the language of the page.
 */
export function sortedBy<Row>(
  rows: Row[],
  columns: Pick<Column<Row>, "key" | "sort">[],
  order: { key: string; down?: boolean } | null,
): Row[] {
  const by = columns.find((column) => column.key === order?.key)?.sort;
  if (!by || !order) return rows;
  const { compare } = new Intl.Collator(language());
  return rows.toSorted((one, other) => {
    const [a, b] = [by(one), by(other)];
    if (a === null || b === null) return Number(a === null) - Number(b === null);
    const way = typeof a === "string" ? compare(a, String(b)) : a - Number(b);
    return order.down ? -way : way;
  });
}

/** Between a phone and a desk the other columns give way to the names. */
const less = (width?: string) => width?.replace(/^[\d.]+/, (size) => String(Number(size) * 0.8));

/** Which of the planes that touch is darkened, because the one before it has the same tone and is not. */
function alternate(groups: Group[]): boolean[] {
  const again: boolean[] = [];
  for (const [place, group] of groups.entries())
    again.push(groups[place - 1]?.tone === group.tone && !again[place - 1]);
  return again;
}

/** The rows in the order of their groups, which is the order in which they are taken. */
export function inOrder<Row>(rows: Row[], groups: Group[], groupOf: (row: Row) => string): Row[] {
  return groups.flatMap((group) => rows.filter((row) => groupOf(row) === group.key));
}

/**
 * Rows under the plane of their state. The head of a group says the state as a word and the count as a
 * large number, and stays in sight while its rows go by. The rows share the height of the window: the fewer
 * there are, the larger each one is.
 */
export function List<Row>({
  label,
  rows,
  rowId,
  groups,
  groupOf,
  columns: every,
  to,
  onOpen,
  sorted: given = null,
  onSort,
  only = null,
  onOnly,
  ticked,
}: ListProps<Row>) {
  // The cell of a folded group goes over all columns, so their number has to be that of the window.
  const [isPhone, isMedium, isSmall] = [useNarrow(), useNarrow(960), useNarrow(1280)];
  const isTight = useNarrow(1100);
  const columns = useMemo(
    () =>
      every.filter(({ from }) => isPhone || !from || (from === "medium" ? !isMedium : !isSmall)),
    [every, isPhone, isMedium, isSmall],
  );
  const [kept, setKept] = useState(given);
  const order = onSort ? given : kept;
  const sorted = useMemo(() => sortedBy(rows, every, order), [rows, every, order]);
  const turn = (key: string) => {
    const next =
      order?.key !== key ? { key, down: false } : order.down ? null : { key, down: true };
    setKept(next);
    onSort?.(next);
  };
  const press = (event: MouseEvent<HTMLElement>, row: Row) => {
    if ((event.target as Element).closest("a, button, input, label, [role=checkbox]")) return;
    if (window.getSelection()?.toString()) return;
    const address = to?.(row);
    if (address !== undefined) return navigate(address);
    // A dialog gives the focus back to where it was, which is then the name of this row.
    event.currentTarget.querySelector<HTMLElement>(steps)?.focus({ preventScroll: true });
    onOpen?.(row);
  };

  const filled = groups.filter((group) => rows.some((row) => groupOf(row) === group.key));
  const again = alternate(filled);
  const inView = only === null ? rows : rows.filter((row) => groupOf(row) === only);
  const drawn = inView.length;
  const none = groups.length - filled.length;
  const folded = only === null ? 0 : filled.filter((group) => group.key !== only).length;
  const allTicked = drawn > 0 && inView.every((row) => ticked?.ids.includes(rowId(row)));

  return (
    <div
      className="docket-list"
      data-docket-list
      data-few={drawn <= 6 || undefined}
      style={{ "--rows": drawn, "--folded": folded, "--none": none } as CSSProperties}
    >
      {/* A phone draws the rows as blocks, and some browsers then forget that this is a table. */}
      {/* biome-ignore lint/a11y/noRedundantRoles: see above. */}
      <table role="table" aria-label={label} onKeyDown={step}>
        <colgroup>
          <col className="docket-list-head-width" />
          {columns.map((column) => (
            <col key={column.key} style={{ width: isTight ? less(column.width) : column.width }} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <td />
            {columns.map((column, place) => {
              const way = order?.key === column.key ? order.down : null;
              const Sign = way ? CaretDownIcon : CaretUpIcon;
              const name = column.sort ? (
                <button type="button" onClick={() => turn(column.key)}>
                  {column.label}
                  {way !== null && <Sign weight="fill" className="docket-icon" aria-hidden />}
                </button>
              ) : (
                column.label
              );
              return (
                <th
                  key={column.key}
                  scope="col"
                  data-end={column.end || undefined}
                  aria-sort={way === null ? undefined : way ? "descending" : "ascending"}
                >
                  {ticked && place === 0 ? (
                    <div className="docket-row-name">
                      <Checkbox
                        hideLabel
                        label={ticked.all}
                        checked={allTicked}
                        partly={!allTicked && ticked.ids.length > 0}
                        onChange={(on) => ticked.onChange(on ? inView.map(rowId) : [])}
                      />
                      {name}
                    </div>
                  ) : (
                    name
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        {groups.map((group) => {
          const own = sorted.filter((row) => groupOf(row) === group.key);
          const isNone = own.length === 0;
          const isFolded = isNone || (only !== null && only !== group.key);
          const head = (
            <th
              scope="rowgroup"
              rowSpan={isFolded ? 1 : own.length}
              className="docket-list-head"
              data-plane={isNone ? undefined : "state"}
              data-tone={isNone ? undefined : group.tone}
              data-again={again[filled.indexOf(group)] || undefined}
            >
              <button
                type="button"
                aria-pressed={onOnly ? only === group.key : undefined}
                // An address can still ask for a group whose last row has left it. Then the head leads back.
                disabled={!onOnly || (isNone && only !== group.key)}
                onClick={() => onOnly?.(only === group.key ? null : group.key)}
              >
                <span>
                  <span>
                    <i>{group.label}</i>
                    {group.sum !== undefined && !isNone && <small>{group.sum}</small>}
                  </span>{" "}
                  <b>{own.length}</b>
                </span>
              </button>
            </th>
          );
          return (
            <tbody
              key={group.key}
              data-folded={(isFolded && !isNone) || undefined}
              data-none={isNone || undefined}
            >
              {isFolded ? (
                <tr>
                  {head}
                  <td colSpan={columns.length} className="docket-list-folded">
                    {inRow(own.map((row) => String(columns[0]?.sort?.(row) ?? rowId(row))))}
                  </td>
                </tr>
              ) : (
                own.map((row, index) => {
                  const id = rowId(row);
                  return (
                    // The link in the first cell does the same for the keyboard.
                    <tr
                      key={id}
                      className="docket-row"
                      data-opens={onOpen || to?.(row) ? true : undefined}
                      data-ticked={ticked?.ids.includes(id) || undefined}
                      onClick={(event) => press(event, row)}
                    >
                      {index === 0 && head}
                      {columns.map((column, place) => (
                        <td
                          key={column.key}
                          data-end={column.end || undefined}
                          data-phone={place === 0 ? "name" : (column.phone ?? "under")}
                          data-column={place > 0 && !column.phone ? column.label : undefined}
                        >
                          {place === 0 ? (
                            <div className="docket-row-name" data-ticks={ticked ? true : undefined}>
                              {ticked && (
                                <Checkbox
                                  hideLabel
                                  label={ticked.label(row)}
                                  checked={ticked.ids.includes(id)}
                                  onChange={(on) =>
                                    ticked.onChange(
                                      on
                                        ? [...ticked.ids, id]
                                        : ticked.ids.filter((other) => other !== id),
                                    )
                                  }
                                />
                              )}
                              {column.cell(row)}
                            </div>
                          ) : (
                            column.cell(row)
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}

export interface RowNameProps {
  /** The address at which the row is open. */
  to?: string;
  /** What a press on the name does, for a row without an address. The name is then a button. */
  onOpen?: () => void;
  /** Beside the name, such as a code. */
  with?: ReactNode;
  /** Under it: what is the matter, or where the thing is. */
  note?: ReactNode;
  /** Before the name: a Mark that says of what kind the thing is. */
  mark?: ReactNode;
  /** The name. A long one goes on in the next line. */
  children: ReactNode;
}

/** The first cell of a row: the name as a link, and a line under it. */
export function RowName({ to, onOpen, with: beside, note, mark, children }: RowNameProps) {
  return (
    <span className="docket-name">
      <b>
        {mark}
        {to ? (
          <Link to={to} plain>
            {children}
          </Link>
        ) : onOpen ? (
          <button type="button" className="docket-opener" onClick={onOpen}>
            {children}
          </button>
        ) : (
          children
        )}
        {beside && <small>{beside}</small>}
      </b>
      {note && <span>{note}</span>}
    </span>
  );
}

export interface QueueProps<Row> {
  /** What the rows are, for a screen reader. */
  label: string;
  rows: Row[];
  rowId: (row: Row) => string;
  groups: Group[];
  groupOf: (row: Row) => string;
  /** The address at which a row is open. A row with neither this nor `onOpen` is only read. */
  to?: (row: Row) => string | undefined;
  /** What a press on a row without an address does. */
  onOpen?: (row: Row) => void;
  /** The open row. None is open beside a page that is about all of them. */
  current?: string;
  /** Its name. */
  name: (row: Row) => string;
  /** One line under the name: what is the matter with it, or where it is. */
  brief?: (row: Row) => ReactNode;
  /** Said while there are no rows, such as beside a form that was opened from an empty list. */
  none?: string;
}

/** A list drawn together to a column, beside the matter that is open. It goes on in the order of the groups. */
export function Queue<Row>({
  label,
  rows,
  rowId,
  groups,
  groupOf,
  to,
  onOpen,
  current,
  name,
  brief,
  none,
}: QueueProps<Row>) {
  const place = useRef<HTMLElement>(null);
  // Another open row has to be brought into sight.
  useLayoutEffect(() => {
    const column = place.current;
    const row = column?.querySelector<HTMLElement>("[aria-current]");
    if (!column || !row) return;
    const above = row.offsetTop - 80;
    const below = row.offsetTop + row.offsetHeight + 80 - column.clientHeight;
    if (column.scrollTop > above) column.scrollTop = above;
    else if (column.scrollTop < below) column.scrollTop = below;
  }, [current]);
  const filled = groups.filter((group) => rows.some((row) => groupOf(row) === group.key));
  const again = alternate(filled);
  return (
    <nav className="docket-queue" aria-label={label} ref={place} data-docket-list onKeyDown={step}>
      {rows.length === 0 && none && <p className="docket-plane-none">{none}</p>}
      {filled.map((group, place) => {
        const own = rows.filter((row) => groupOf(row) === group.key);
        return (
          <section key={group.key}>
            <h2 data-plane="state" data-tone={group.tone} data-again={again[place] || undefined}>
              {group.label} <b>{own.length}</b>
            </h2>
            <ul>
              {own.map((row) => {
                const here = rowId(row) === current;
                const address = to?.(row);
                const inside = (
                  <>
                    <b>{name(row)}</b>
                    {brief && <span>{brief(row)}</span>}
                  </>
                );
                return (
                  <li key={rowId(row)}>
                    {address === undefined && onOpen ? (
                      <button
                        type="button"
                        className="docket-opener"
                        aria-current={here ? "true" : undefined}
                        onClick={() => onOpen(row)}
                      >
                        {inside}
                      </button>
                    ) : address === undefined ? (
                      <div aria-current={here ? "true" : undefined}>{inside}</div>
                    ) : (
                      <a
                        href={hrefOf(address)}
                        aria-current={here ? "true" : undefined}
                        onClick={(event) => {
                          const all = inOrder(rows, groups, groupOf).map(rowId);
                          const back = all.indexOf(rowId(row)) < all.indexOf(current ?? "");
                          pressLink(event, address, back ? "previous" : "next");
                        }}
                      >
                        {inside}
                      </a>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </nav>
  );
}

export interface BulkBarProps {
  /** How many rows are ticked. */
  count: number;
  /** The whole phrase, such as "3 selected". Its number is written stronger, wherever the language puts it. */
  words: (count: number) => string;
  /** The name of the button that takes all ticks away. */
  clear: string;
  onClear: () => void;
  /** Buttons for all ticked rows, the main one last. */
  children: ReactNode;
}

/** What can be done with the ticked rows. It takes the place of what is in the foot otherwise. */
export function BulkBar({ count, words, clear, onClear, children }: BulkBarProps) {
  return (
    <div className="docket-bulk" role="toolbar" aria-label={words(count)}>
      <IconButton label={clear} icon={CloseSign} onClick={onClear} />
      <p>
        <Phrase>{words(count)}</Phrase>
      </p>
      <div>{children}</div>
    </div>
  );
}

export interface PaginationProps {
  /** The first and the last row in view, and how many there are, in words, such as "1 to 50 of 1,204". */
  words: string;
  onPrevious?: () => void;
  onNext?: () => void;
  previousLabel: string;
  nextLabel: string;
}

/** Goes through a list that is sent in parts. Without a handler a button is off. */
export function Pagination({
  words,
  onPrevious,
  onNext,
  previousLabel,
  nextLabel,
}: PaginationProps) {
  return (
    <div className="docket-pagination">
      <span className="docket-digits">{words}</span>
      <Button small disabled={!onPrevious} onClick={onPrevious}>
        {previousLabel}
      </Button>
      <Button small disabled={!onNext} onClick={onNext}>
        {nextLabel}
      </Button>
    </div>
  );
}

/** A number in a row that is read before the words around it. Up to eight letters stay in one line, or four signs of Chinese. */
export function Large({ children, tone }: { children: ReactNode; tone?: Tone }) {
  return (
    <b
      className={join("docket-large", "docket-digits")}
      data-short={(typeof children === "string" && lettersOf(children) <= 8) || undefined}
      data-plane={tone && "state"}
      data-tone={tone}
    >
      {children}
    </b>
  );
}
