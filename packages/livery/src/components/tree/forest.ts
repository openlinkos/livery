import type { TreeProps } from "@openlinkos/livery-spec/runtime";

export type Entry = TreeProps["items"][number];

export interface Row {
  readonly entry: Entry;
  /** From 1, as `aria-level` counts. */
  readonly level: number;
  readonly position: number;
  readonly size: number;
  /** It contains others, or could. */
  readonly container: boolean;
  readonly open: boolean;
  /** It is open and there is nothing in it. */
  readonly empty: boolean;
}

export interface Forest {
  readonly byId: ReadonlyMap<string, Entry>;
  /** What each entry contains. Under `undefined` are those at the top. */
  readonly inside: ReadonlyMap<string | undefined, readonly Entry[]>;
}

export function forestOf(items: readonly Entry[]): Forest {
  const byId = new Map(items.map((entry) => [entry.id, entry]));
  const inside = new Map<string | undefined, Entry[]>();
  for (const entry of items) {
    const parent = entry.parent !== undefined && byId.has(entry.parent) ? entry.parent : undefined;
    const siblings = inside.get(parent);
    if (siblings) siblings.push(entry);
    else inside.set(parent, [entry]);
  }
  return { byId, inside };
}

/** The entries that lead to one, the nearest first. */
export function above({ byId }: Forest, id: string | null): readonly string[] {
  const found: string[] = [];
  let parent = id === null ? undefined : byId.get(id)?.parent;
  while (parent !== undefined && byId.has(parent) && !found.includes(parent)) {
    found.push(parent);
    parent = byId.get(parent)?.parent;
  }
  return found;
}

/** The entries that are shown, one under the other. */
export function rowsOf(forest: Forest, open: ReadonlySet<string>): readonly Row[] {
  const rows: Row[] = [];
  const walk = (parent: string | undefined, level: number) => {
    const entries = forest.inside.get(parent) ?? [];
    for (const [index, entry] of entries.entries()) {
      const full = forest.inside.has(entry.id);
      const container = full || entry.container === true;
      const row = {
        entry,
        level,
        position: index + 1,
        size: entries.length,
        container,
        open: container && open.has(entry.id),
      };
      rows.push({ ...row, empty: row.open && !full });
      if (row.open) walk(entry.id, level + 1);
    }
  };
  walk(undefined, 1);
  return rows;
}

/** Of what stands in an entry, all or some is chosen. */
export type Share = "all" | "some";

export interface Choice {
  /** The IDs of what is chosen: entries that contain nothing, and what is not in the list. */
  readonly ids: ReadonlySet<string>;
  /** For every entry of which something is chosen, how much. */
  readonly shares: ReadonlyMap<string, Share>;
}

/** What contains nothing itself, in an entry and all that it contains, or the entry itself. */
export function leavesOf({ inside }: Forest, id: string): readonly string[] {
  const found: string[] = [];
  const seen = new Set<string>();
  const walk = (one: string) => {
    if (seen.has(one)) return;
    seen.add(one);
    const entries = inside.get(one);
    if (!entries) found.push(one);
    for (const entry of entries ?? []) walk(entry.id);
  };
  walk(id);
  return found;
}

/** What is chosen, when the project may have given the ID of an entry for all that is in it. */
export function choiceOf(forest: Forest, selected: readonly string[]): Choice {
  const ids = new Set(selected.flatMap((id) => leavesOf(forest, id)));
  const shares = new Map<string, Share>();
  const walk = ({ id }: Entry): Share | undefined => {
    const inner = forest.inside.get(id)?.map(walk) ?? [ids.has(id) ? "all" : undefined];
    const share = inner.every((one) => one === "all")
      ? "all"
      : inner.some((one) => one !== undefined)
        ? "some"
        : undefined;
    if (share) shares.set(id, share);
    return share;
  };
  if (ids.size > 0) forest.inside.get(undefined)?.forEach(walk);
  return { ids, shares };
}

/** The index of the next row that starts with what was typed, after the last one from the start. */
export function find(rows: readonly Row[], from: number, typed: string, locale: string): number {
  const text = typed.toLocaleLowerCase(locale);
  // The same letter again and again goes from one to the next.
  const same = [...text].every((letter) => text.startsWith(letter));
  const wanted = same ? ([...text][0] ?? "") : text;
  for (let step = same ? 1 : 0; step <= rows.length; step++) {
    const index = (from + step) % rows.length;
    if (rows[index]?.entry.label.toLocaleLowerCase(locale).startsWith(wanted)) return index;
  }
  return -1;
}
