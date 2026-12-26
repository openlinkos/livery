import type { ComboboxProps } from "@openlinkos/livery-spec/runtime";
import { useMemo, useState } from "react";
import type { Group } from "../../lists/groups.ts";
import { prepare, search } from "../../lists/search.ts";

export type ComboboxItem = ComboboxProps["items"][number];

/**
 * The options by their id, also those that were there before. What is picked keeps its words when a
 * search brings other options.
 */
export function useKnown(items: readonly ComboboxItem[]): ReadonlyMap<string, ComboboxItem> {
  const [known] = useState(() => new Map<string, ComboboxItem>());
  for (const item of items) known.set(item.id, item);
  return known;
}

/** The ids of the options that fit, in groups, and how many fit. */
export function useFitting(items: readonly ComboboxItem[], typed: string) {
  const prepared = useMemo(() => prepare(items), [items]);
  return useMemo(() => {
    const { groups, count } = search(prepared, typed);
    const ids: readonly Group<string>[] = groups.map(({ heading, items }) => ({
      heading,
      items: items.map(({ entry }) => entry.id),
    }));
    return { groups: ids, count };
  }, [prepared, typed]);
}
