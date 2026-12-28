import {
  lastAddress,
  orderIn,
  setOrder,
  setQuery,
  text,
  useAddress,
  useFormAt,
  useQueryOf,
} from "@openlinkos/livery-example";
import { type ReactNode, useState } from "react";
import { type Column, type Group, inOrder, sortedBy } from "../components/list";

export interface RowsOf<Row> {
  /** The address of the page, such as /stock. A row is open at the address of the page and its own id. */
  page: string;
  label: string;
  all: Row[];
  columns: Column<Row>[];
  groups: Group[];
  groupOf: (row: Row) => string;
  /** What the search looks in. */
  words: (row: Row) => string;
  keeps?: (row: Row, query: URLSearchParams) => boolean;
  name: (row: Row) => string;
  brief: (row: Row) => ReactNode;
}

/**
 * The rows of a page as its address asks for them. The list, the column beside the open matter and the way
 * to the next one get the same rows in the same order.
 */
export function useRows<Row extends { id: string }>({
  page,
  label,
  all,
  columns,
  groups,
  groupOf,
  words,
  keeps = () => true,
  name,
  brief,
}: RowsOf<Row>) {
  const { path } = useAddress();
  const query = useQueryOf(page);
  const form = useFormAt(path);
  const [ticks, setTicks] = useState<string[]>([]);
  const typed = query.get("q") ?? "";
  const only = query.get("state");
  const sorted = orderIn(query);
  const wanted = typed.trim().toLowerCase();
  const found = sortedBy(
    all.filter((row) => keeps(row, query) && words(row).toLowerCase().includes(wanted)),
    columns,
    sorted,
  );
  // What is folded away is not ticked either, so that nothing is done to a row that nobody sees.
  const ticked = ticks.filter((id) =>
    found.some((row) => row.id === id && (!only || groupOf(row) === only)),
  );
  // An id has no slash. What stands after one is the address of a form, or of nothing.
  const id = path === page ? "" : path.slice(page.length + 1);
  const to = (row: Row) => `${page}/${row.id}`;
  const shared = { label, rows: found, rowId: (row: Row) => row.id, groups, groupOf, to };

  return {
    query,
    form,
    id,
    /** The open one, if there is one at this address. */
    open: all.find((row) => row.id === id),
    found,
    ticked,
    untick: () => setTicks([]),
    clear: () => setQuery({ q: null, state: null, field: null, lead: null, kind: null }),
    back: { to: lastAddress(page), label },
    find: { hint: "/", value: typed, onChange: (value: string) => setQuery({ q: value }) },
    list: {
      ...shared,
      columns,
      sorted,
      onSort: setOrder,
      only,
      onOnly: (key: string | null) => setQuery({ state: key }),
    },
    ticks: {
      ids: ticked,
      onChange: setTicks,
      label: name,
      all: `${text.all} ${label.toLowerCase()}`,
    },
    queue: { ...shared, current: id.replace(/\/edit$/, ""), name, brief },
    turn: {
      order: inOrder(found, groups, groupOf).map(to),
      current: `${page}/${id}`,
      previousLabel: text.frame.previous,
      nextLabel: text.frame.next,
      words: text.frame.place,
    },
  };
}
