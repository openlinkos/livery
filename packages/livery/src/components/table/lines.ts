import type { TableColumn, TableSort } from "@openlinkos/livery-spec/runtime";
import {
  type ColumnDef,
  createSortedRowModel,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { useMemo } from "react";
import { useKept } from "../../foundation/index.ts";
import { type Family, type Item, type RowLine, standing } from "./standing.ts";

/** What stands below the header, one under the other. */
export type Line<Row> = RowLine<Row> | GroupLine<Row> | DetailLine<Row>;

export interface GroupLine<Row> {
  readonly key: string;
  readonly group: { readonly title: string; readonly rows: readonly Row[] };
  readonly item?: undefined;
  readonly of?: undefined;
}

/** What an open row shows, on a line of its own under it. */
export interface DetailLine<Row> {
  readonly key: string;
  readonly of: RowLine<Row>;
  readonly item?: undefined;
  readonly group?: undefined;
}

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
});

type Value = string | number | Date | undefined;

interface Lines<Row> {
  readonly items: readonly Item<Row>[];
  readonly columns: readonly TableColumn<Row>[];
  readonly sort: TableSort | null;
  readonly hidden: readonly string[];
  readonly group: ((row: Row) => string) | undefined;
  readonly parent: ((row: Row) => string | null | undefined) | undefined;
  /** Whether an open row has a line of its own under it. */
  readonly hasDetail: (row: Row) => boolean;
  readonly open: readonly string[];
  readonly locale: string;
}

/** An item with the value that the table is sorted by. */
interface Sortable<Row> {
  readonly item: Item<Row>;
  readonly value: Value;
}

const sameValues = (some: readonly Value[], others: readonly Value[]) =>
  some.length === others.length &&
  some.every((value, index) => {
    const other = others[index];
    return Object.is(
      value instanceof Date ? value.getTime() : value,
      other instanceof Date ? other.getTime() : other,
    );
  });

const nothing: readonly never[] = [];

/** What `read` says of every item, and the same list as long as it says the same. */
function useRead<Row, Read extends Value>(
  items: readonly Item<Row>[],
  read: ((row: Row) => Read) | undefined,
): readonly Read[] {
  const all = useMemo(
    () => (read ? items.map(({ row }) => read(row)) : (nothing as readonly Read[])),
    [items, read],
  );
  return useKept(all, sameValues);
}

/**
 * The lines in the order in which they stand, with the headings of groups, the rows under open rows
 * and what these show, and the columns.
 *
 * Sorting is what costs, and after it the lines, because every one that is another object is drawn
 * again. So this is done in steps, each only when what it needs is another: the order when the rows,
 * the sort or the values to sort by are, where each row stands when that, its group or its parent
 * is, and what is shown when a row is opened. Not because `columns` or a function was written in
 * place and is another one at every render.
 */
export function useLines<Row>(given: Lines<Row>) {
  const { items, columns, sort, hidden, group, parent, hasDetail, open, locale } = given;
  const sortValue = columns.find(({ id }) => id === sort?.column)?.sortValue;
  const toSortBy = useMemo(
    () =>
      sortValue &&
      ((row: Row): Value => {
        const value = sortValue(row);
        return value === null || value === "" ? undefined : value;
      }),
    [sortValue],
  );
  const values = useRead(items, toSortBy);
  const data = useMemo(
    () => items.map((item, index): Sortable<Row> => ({ item, value: values[index] })),
    [items, values],
  );
  const ids = useKept(
    columns.map(({ id }) => id),
    sameValues,
  );
  const sortable = sortValue !== undefined;
  const definitions = useMemo(() => {
    const words = new Intl.Collator(locale, { numeric: true, sensitivity: "base" });
    const compare = (one: Value, other: Value) =>
      typeof one === "string" && typeof other === "string"
        ? words.compare(one, other)
        : Number(one) - Number(other);
    return ids.map(
      (id): ColumnDef<typeof features, Sortable<Row>> => ({
        id,
        accessorFn: ({ value }) => value,
        enableSorting: sortable,
        sortUndefined: "last",
        sortFn: (one, other) => compare(one.original.value, other.original.value),
      }),
    );
  }, [ids, sortable, locale]);

  const column = sort?.column;
  const descending = sort?.direction === "descending";
  const sorting = useMemo(
    () => (column === undefined ? [] : [{ id: column, desc: descending }]),
    [column, descending],
  );
  const away = useKept(hidden, sameValues);
  const table = useTable({
    features,
    columns: definitions,
    data,
    getRowId: idOf,
    state: { sorting },
  });

  // Where every row stands, whether it is shown or not.
  const { rows: sorted } = table.getSortedRowModel();
  const groupNames = useRead(items, group);
  const parentIds = useRead(
    items,
    useMemo(() => parent && ((row: Row) => parent(row) ?? undefined), [parent]),
  );
  const { rows, families, byId } = useMemo(
    () => standing(sorted.map(idAndRow), items, groupNames, parentIds),
    [sorted, items, groupNames, parentIds],
  );

  // What is shown of it.
  const opened = useKept(
    open.filter((id) => byId.has(id)),
    sameValues,
  );
  const detailed = useKept(
    opened.filter((id) => {
      const line = byId.get(id);
      return line !== undefined && hasDetail(line.item.row);
    }),
    sameValues,
  );
  const lines = useMemo(
    () => shown(rows, families, opened, detailed),
    [rows, families, opened, detailed],
  );

  // The same list as long as nothing is another, so that the rows need not be drawn again.
  const inView = useMemo(() => columns.filter(({ id }) => !away.includes(id)), [columns, away]);
  /** How many there would be with every row open, without what these show. */
  const count = rows.length + families.filter(({ heading }) => heading).length;
  return { lines, rows, byId, opened, count, columns: inView };
}

const idOf = <Row>({ item }: Sortable<Row>) => item.id;
const idAndRow = <Row>({ original }: { readonly original: Sortable<Row> }) => original.item;

/** One under the other: the headings, the rows that no closed one hides, and what is open. */
function shown<Row>(
  rows: readonly RowLine<Row>[],
  families: readonly Family<Row>[],
  open: readonly string[],
  detailed: readonly string[],
): readonly Line<Row>[] {
  const [first] = families;
  // Nothing is under anything: these are all of them.
  if (!first?.heading && first?.top.length === rows.length && detailed.length === 0) return rows;
  const isOpen = new Set(open);
  const hasDetail = new Set(detailed);
  const lines: Line<Row>[] = [];
  const add = (line: RowLine<Row>) => {
    const { id } = line.item;
    lines.push(line);
    if (hasDetail.has(id)) lines.push(line.detail);
    if (isOpen.has(id)) line.below.forEach(add);
  };
  for (const { heading, top } of families) {
    if (heading) lines.push(heading);
    top.forEach(add);
  }
  return lines;
}
