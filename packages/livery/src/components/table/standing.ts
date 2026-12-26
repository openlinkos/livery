import type { DetailLine, GroupLine } from "./lines.ts";

/** A row with its ID, which is asked for once. */
export interface Item<Row> {
  readonly id: string;
  readonly row: Row;
}

export interface RowLine<Row> {
  readonly key: string;
  readonly item: Item<Row>;
  /** Every second one below the header, the heading of its group, or the row that it stands under. */
  readonly even: boolean;
  /** Under how many rows it stands, one under the other. */
  readonly level: number;
  /** Which one it is of those beside it, from 1 on, and how many they are. */
  readonly position: number;
  readonly size: number;
  /** The row that it stands under. */
  readonly above: RowLine<Row> | undefined;
  /** Those that stand under it. */
  readonly below: readonly RowLine<Row>[];
  /** The line for what it shows when it is open. Its own, so that it is drawn once. */
  readonly detail: DetailLine<Row>;
  readonly group?: undefined;
  readonly of?: undefined;
}

/** The rows at the top of a group, or of the whole table when there are no groups. */
export interface Family<Row> {
  readonly heading: GroupLine<Row> | undefined;
  readonly top: readonly RowLine<Row>[];
}

interface Standing<Row> {
  /** Every row, also those under closed ones, one under the other. */
  readonly rows: readonly RowLine<Row>[];
  readonly families: readonly Family<Row>[];
  readonly byId: ReadonlyMap<string, RowLine<Row>>;
}

/**
 * Puts each row under the one that it belongs to, and those at the top under the heading of their
 * group. `sorted` are the rows in the order in which they stand beside each other, `given` the same
 * in the order of the project, with their groups and their parents.
 */
export function standing<Row>(
  sorted: readonly Item<Row>[],
  given: readonly Item<Row>[],
  groups: readonly string[],
  parents: readonly (string | undefined)[],
): Standing<Row> {
  const { top, under } = branches(sorted, given, parents);
  const rows: RowLine<Row>[] = [];
  const byId = new Map<string, RowLine<Row>>();
  const place = (items: readonly Item<Row>[], above?: RowLine<Row>): readonly RowLine<Row>[] => {
    // Rows that go round in a circle stand under each other once.
    const beside = under.size > 0 ? items.filter(({ id }) => !byId.has(id)) : items;
    return beside.map((item, index) => {
      const line: Building<Row> = {
        key: `row ${item.id}`,
        item,
        even: index % 2 === 1,
        level: above ? above.level + 1 : 0,
        position: index + 1,
        size: beside.length,
        above,
        below: none,
        detail: undefined as never,
      };
      line.detail = { key: `detail ${item.id}`, of: line };
      rows.push(line);
      byId.set(item.id, line);
      const below = under.get(item.id);
      if (below) line.below = place(below, line);
      return line;
    });
  };
  if (groups.length === 0)
    return { families: [{ heading: undefined, top: place(top) }], rows, byId };

  // Groups stand in the order of the rows as they were given, whatever the sort is.
  const nameOf = new Map(given.map(({ id }, index) => [id, groups[index] ?? ""]));
  const atTop = new Set(top.map(({ id }) => id));
  const members = new Map<string, Item<Row>[]>();
  for (const { id } of given) if (atTop.has(id)) members.set(nameOf.get(id) ?? "", []);
  for (const item of top) members.get(nameOf.get(item.id) ?? "")?.push(item);
  const families = [...members].map(([title, items]): Family<Row> => {
    const first = rows.length;
    const lines = place(items);
    // All of them count, also those that stand under others.
    const all = rows.slice(first).map(({ item }) => item.row);
    return { heading: { key: `group ${title}`, group: { title, rows: all } }, top: lines };
  });
  return { families, rows, byId };
}

type Building<Row> = { -readonly [Key in keyof RowLine<Row>]: RowLine<Row>[Key] };

const none: readonly never[] = [];

interface Branches<Row> {
  readonly top: readonly Item<Row>[];
  readonly under: ReadonlyMap<string, readonly Item<Row>[]>;
}

/** Which rows stand at the top, and which under which other one. None is lost, whatever is given. */
function branches<Row>(
  sorted: readonly Item<Row>[],
  given: readonly Item<Row>[],
  parents: readonly (string | undefined)[],
): Branches<Row> {
  const under = new Map<string, Item<Row>[]>();
  if (parents.every((parent) => parent === undefined)) return { top: sorted, under };
  const known = new Set(given.map(({ id }) => id));
  const parentOf = new Map(given.map(({ id }, index) => [id, parents[index]]));
  const top: Item<Row>[] = [];
  for (const item of sorted) {
    const parent = parentOf.get(item.id);
    if (parent === undefined || !known.has(parent)) top.push(item);
    else {
      const beside = under.get(parent);
      if (beside) beside.push(item);
      else under.set(parent, [item]);
    }
  }
  const reached = new Set<string>();
  const reach = ({ id }: Item<Row>): void => {
    if (reached.has(id)) return;
    reached.add(id);
    under.get(id)?.forEach(reach);
  };
  top.forEach(reach);
  // Rows that say of each other that they stand under it: the first of them stands at the top.
  for (const item of reached.size < sorted.length ? sorted : []) {
    if (reached.has(item.id)) continue;
    top.push(item);
    reach(item);
  }
  return { top, under };
}
