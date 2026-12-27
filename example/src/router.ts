import { useMemo, useSyncExternalStore } from "react";

/**
 * The addresses of the application. This belongs to the project: a style is given `go` and `path`
 * and does not change them.
 */
let base = "";
const listeners = new Set<() => void>();
/** The address at which each page was last shown, with its search and its filters. */
const last = new Map<string, string>();
const tell = () => {
  remember();
  for (const listener of listeners) listener();
};

export function startAt(root: string) {
  base = root.replace(/\/$/, "");
  remember();
}

export const href = (to: string) => base + to;
const read = () => (window.location.pathname.slice(base.length) || "/") + window.location.search;

const remember = () => last.set(read().split("?")[0] ?? "/", read());

/** Where a page is gone back to: as it was, or as it is without a query when it was not shown yet. */
export const lastAddress = (path: string) => last.get(path) ?? path;

export function go(to: string, { replace = false } = {}) {
  if (to === read()) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", href(to));
  tell();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAddress() {
  const address = useSyncExternalStore(subscribe, read, () => "/");
  return useMemo(() => {
    const [path = "/", query = ""] = address.split("?");
    return { address, path, query: new URLSearchParams(query) };
  }, [address]);
}

export const currentAddress = read;

/** The query of a page, also while an object or a form is shown over that page. */
export function useQueryOf(page: string): URLSearchParams {
  const { path, query } = useAddress();
  const kept = path === page ? query.toString() : (lastAddress(page).split("?")[1] ?? "");
  return useMemo(() => new URLSearchParams(kept), [kept]);
}

/** Changes the query of the address: null takes a name out. */
export function setQuery(changes: Record<string, string | null>) {
  const [path = "/", query = ""] = read().split("?");
  const next = new URLSearchParams(query);
  for (const [name, value] of Object.entries(changes)) {
    if (value === null || value === "") next.delete(name);
    else next.set(name, value);
  }
  const written = next.toString();
  go(path + (written && `?${written}`), { replace: true });
}

/** The column that a list is put in order by, and in which direction. */
export interface Order {
  key: string;
  down: boolean;
}

/** The order of a list, which its address keeps as `by=weight`, or as `by=-weight` from the largest down. */
export function orderIn(query: URLSearchParams): Order | null {
  const by = query.get("by");
  return by ? { key: by.replace(/^-/, ""), down: by.startsWith("-") } : null;
}
export const setOrder = (order: Order | null) =>
  setQuery({ by: order && `${order.down ? "-" : ""}${order.key}` });

/** The browser's own Back and Forward. `turn` may show the change as a movement. */
export function onHistory(turn: (change: () => void) => void) {
  const listener = () => turn(tell);
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}
