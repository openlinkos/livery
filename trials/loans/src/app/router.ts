import { useSyncExternalStore } from "react";
import { connect } from "../ledger/lib/navigation";

/** The lists keep their last address while one of their objects or a form lies over them. */
const lists = new Map([
  ["/loans", "/loans"],
  ["/objects", "/objects"],
  ["/couriers", "/couriers"],
]);
const listeners = new Set<() => void>();
const read = () => window.location.pathname + window.location.search;
let address = read();

function changed() {
  address = read();
  const [path = ""] = address.split("?");
  if (lists.has(path)) lists.set(path, address);
  for (const listener of listeners) listener();
}

export function push(to: string) {
  if (to === read()) return;
  window.history.pushState(null, "", to);
  changed();
}

/** For a search: each letter changes the address and adds nothing to the history. */
export function replace(to: string) {
  window.history.replaceState(null, "", to);
  changed();
}

export const listAddress = (path: string) => lists.get(path) ?? path;

export function useAddress() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => address,
  );
}

/** The query of a list, also while something lies over it, and how to change it. */
export function useQuery(path: string) {
  useAddress();
  const query = new URLSearchParams(listAddress(path).split("?")[1]);
  const change = (next: Record<string, string | null>, how: "push" | "replace" = "push") => {
    const wanted = new URLSearchParams(query);
    for (const [key, value] of Object.entries(next)) {
      if (value) wanted.set(key, value);
      else wanted.delete(key);
    }
    const text = wanted.toString();
    (how === "push" ? push : replace)(text ? `${path}?${text}` : path);
  };
  return [query, change] as const;
}

export function startRouter() {
  changed();
  window.addEventListener("popstate", changed);
  connect({
    href: (to) => to,
    go: push,
    current: read,
    order: [["/"], ["/loans", "/couriers"], ["/objects"], ["/settings"]],
  });
}
