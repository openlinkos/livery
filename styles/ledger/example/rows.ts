import { orderIn, setOrder, setQuery, text, useQueryOf } from "@openlinkos/livery-example";
import { type Column, inOrder } from "../components/table";

/**
 * The rows of a list as its address asks for them: found by the search, kept by the filters, in one state,
 * in one order. The page of an object uses the same rows for the way to the one above and below it.
 */
export function useRows<Row extends { id: string }>(
  page: string,
  all: Row[],
  columns: Column<Row>[],
  {
    words,
    stateOf,
    keeps = () => true,
  }: {
    /** What the search looks in. */
    words: (row: Row) => string;
    stateOf?: (row: Row) => string;
    keeps?: (row: Row, query: URLSearchParams) => boolean;
  },
) {
  const query = useQueryOf(page);
  const typed = query.get("q") ?? "";
  const state = query.get("state");
  const sorted = orderIn(query);
  const wanted = typed.trim().toLowerCase();
  const found = all.filter((row) => keeps(row, query) && words(row).toLowerCase().includes(wanted));
  const rows = inOrder(
    state && stateOf ? found.filter((row) => stateOf(row) === state) : found,
    columns,
    sorted,
  );
  return {
    query,
    found,
    rows,
    state,
    typed,
    setTyped: (value: string) => setQuery({ q: value }),
    choose: (key: string | null) => setQuery({ state: key }),
    /** For the table. */
    order: { sorted, onSort: setOrder },
    /** For the page of an object. */
    beside: (id: string) => ({
      order: rows.map((row) => `${page}/${row.id}`),
      current: `${page}/${id}`,
      previousLabel: text.frame.previous,
      nextLabel: text.frame.next,
    }),
  };
}
