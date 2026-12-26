export interface Group<Entry> {
  readonly heading: string | undefined;
  readonly items: readonly Entry[];
}

/**
 * Entries with the same `group` stand together under its name, where the first of them stands. The
 * ones without a group stay between them.
 */
export function inGroups<Entry>(
  entries: readonly Entry[],
  nameOf: (entry: Entry) => string | undefined,
): readonly Group<Entry>[] {
  const groups: { heading: string | undefined; items: Entry[] }[] = [];
  const named = new Map<string, Entry[]>();
  for (const entry of entries) {
    const heading = nameOf(entry) || undefined;
    const last = groups.at(-1);
    const items =
      heading === undefined ? last && last.heading === undefined && last.items : named.get(heading);
    if (items) items.push(entry);
    else {
      const group = { heading, items: [entry] };
      groups.push(group);
      if (heading !== undefined) named.set(heading, group.items);
    }
  }
  return groups;
}
