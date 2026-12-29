/**
 * The fields of the data of an application: how each is called, and how it is changed in memory, to see which page
 * says something else then. Nothing here knows of a page.
 */

export type Value =
  string | number | boolean | null | undefined | Value[] | { [name: string]: Value };

/** The way to a field in an answer or a module. "[]" goes through a list, and "{}" through a table of names. */
export type Way = string[];

/**
 * How a field is changed. Each kind of field has two ways, because one alone can be missed: two records that change
 * places leave the same words on the page, and a bar that is full stays full.
 */
export type How =
  /** A mark is put behind the words, and can be found in the page. */
  | "words"
  /** Each value becomes the one that follows among all that are known. */
  | "next"
  /** All become the first of those that are known. */
  | "same"
  | "more"
  | "less"
  | "later"
  | "sooner"
  | "flip"
  /** A list gets more records. It is tried where an interface may count them itself. */
  | "longer";

export interface Change {
  way: Way;
  how: How;
  mark: string;
  /** The values that the field has anywhere, as JSON and in order. */
  known: string[];
}

/** So many records a list gets more. No page draws them by chance. */
export const longerBy = 17;

/** The lists of an answer that hold as many records as this field of it says, by the way to them. */
export function listsCounted(value: unknown, way: Way): { way: Way; many: number }[] {
  if (way.includes("[]") || way.includes("{}")) return [];
  const many = way.reduce<unknown>(
    (one, name) => (one as Record<string, unknown> | undefined)?.[name],
    value,
  );
  if (typeof many !== "number" || many < 1) return [];
  const found: { way: Way; many: number }[] = [];
  const walk = (one: unknown, at: Way) => {
    if (typeof one !== "object" || one === null || at.length > 3) return;
    if (Array.isArray(one)) {
      if (one.length === many) found.push({ way: at, many });
      return;
    }
    for (const [name, it] of Object.entries(one)) walk(it, [...at, name]);
  };
  walk(value, []);
  return found.filter((one) => one.way.length > 0);
}

/**
 * Changes one field in every record. It runs here and inside a page, where it is sent as text, so it knows nothing
 * of this file. It says how many values it has changed.
 */
export function bend(holder: unknown, { way, how, mark, known }: Change): number {
  const day = 86_400_000;
  // Each field by an amount of its own. Two that are changed alike can hide each other: a number and the one that it
  // is set against, or a count that is gone in one place and has come in another.
  const by = Number.parseInt(mark.replace(/^qz/, ""), 36) % 23 || 0;
  const moved = (value: string, by: number) =>
    value.replace(
      /^(\d{4}-\d\d-\d\d)(?:([T ])(\d\d:\d\d)(:\d\d)?)?/,
      (all: string, date: string, gap = "", time = "00:00", seconds = "") => {
        const at = Date.parse(`${date}T${time}${seconds || ":00"}Z`) + by;
        if (Number.isNaN(at)) return all;
        const now = new Date(at).toISOString();
        const clock = gap && gap + now.slice(11, seconds ? 19 : 16);
        return now.slice(0, 10) + clock;
      },
    );
  const other = (value: Value): Value => {
    if (how === "flip") return typeof value === "boolean" ? !value : value;
    if (how === "next" || how === "same") {
      const at = how === "same" ? 0 : (known.indexOf(JSON.stringify(value)) + 1) % known.length;
      return JSON.parse(known[at] ?? "null") as Value;
    }
    if (typeof value === "number") {
      const now = how === "more" ? value * 1.37 + 1 + by : how === "less" ? value * 0.41 : value;
      return Number.isInteger(value) ? Math.round(now) : now;
    }
    if (typeof value !== "string") return value;
    if (how === "words") return value.includes("@") ? `${mark}${value}` : `${value} ${mark}`;
    // Not a whole number of days, because a page can say the hour alone.
    if (how === "later") return moved(value, day + 3_661_000 + by * 420_000);
    if (how === "sooner") return moved(value, -(40 + by) * day - 18_420_000);
    return value;
  };
  let changed = 0;
  const go = (one: unknown, at: number) => {
    if (typeof one !== "object" || one === null) return;
    const part = way[at] ?? "";
    const holder = one as Record<string, Value>;
    const isMany = part === "[]" ? Array.isArray(one) : part === "{}" && !Array.isArray(one);
    const names = isMany ? Object.keys(one) : part in one ? [part] : [];
    for (const name of names) {
      const value = holder[name];
      if (at < way.length - 1) go(value, at + 1);
      else if (how === "longer") {
        if (!Array.isArray(value) || value.length === 0) continue;
        holder[name] = [...value, ...Array.from({ length: Number(mark) }, () => value.at(-1))];
        changed++;
      } else if (value != null && typeof value !== "object") {
        const next = other(value);
        if (next === value || next == null) continue;
        try {
          holder[name] = next;
          changed++;
        } catch {
          // A module can give away what nobody may change.
        }
      }
    }
  };
  go(holder, 0);
  return changed;
}

/** An object that is no record: a table with names that come from the data, such as the texts of a language. */
const isTable = (names: string[]) =>
  names.length > 40 || names.some((one) => !/^[A-Za-z_$][\w$]*$/.test(one));

/** How many different values of a field are kept. Among more than these nobody needs the next one. */
const enough = 200;

export interface Leaf {
  way: Way;
  /** Its different values, as JSON. */
  values: Set<string>;
}

/** Everything in a value that is no list and no object, by the way to it. */
export function leavesOf(value: unknown): Leaf[] {
  const found = new Map<string, Leaf>();
  const walk = (one: unknown, way: Way) => {
    if (one == null || way.length > 10) return;
    if (typeof one === "object") {
      const all = Object.entries(one);
      const isMany = Array.isArray(one) ? "[]" : isTable(all.map(([name]) => name)) && "{}";
      for (const [name, it] of all) walk(it, [...way, isMany || name]);
      return;
    }
    if (way.length === 0) return;
    const key = way.join("\n");
    const known = found.get(key) ?? { way, values: new Set() };
    found.set(key, known);
    if (known.values.size < enough) known.values.add(JSON.stringify(one));
  };
  walk(value, []);
  return [...found.values()];
}

/**
 * An answer without the words of the interface, by names such as "pumps.title", and what is said of them beside them.
 * They are no data. A list that comes with them is.
 */
export function withoutLanguage(leaves: Leaf[]): Leaf[] {
  const isWords = ({ way, values }: Leaf) =>
    way.at(-1) === "{}" && values.size >= 100 && [...values].every((one) => one.startsWith('"'));
  return leaves.some(isWords) ? leaves.filter(({ way }) => way.includes("[]")) : leaves;
}

/** The name by which the application itself finds a record. Another one would lead nowhere. */
const isId = (name: string) => /^(id|key|slug|uuid|_id)$/i.test(name);

/** The names of the records themselves, such as "A-100" in { "id": "A-100" }. */
export const idsIn = (leaves: Leaf[]): string[] =>
  leaves
    .filter(({ way }) => isId(way.at(-1) ?? ""))
    .flatMap(({ values }) => [...values].map((one) => JSON.parse(one) as unknown))
    .filter((one) => typeof one === "string");

/** Around a list stands a word that says nothing of it. */
const isAround = (name: string) =>
  /^(data|items?|results?|rows|list|records|nodes?|edges|entries|content|docs|hits|values?|body)$/i.test(
    name,
  );
/** One word for a record and for many of them: "pump" and "pumps". */
const isOneOf = (one: string, many: string) => {
  const [a, b] = [one, many].map((it) => it.toLowerCase().replace(/[-_]/g, "")) as [string, string];
  return a === b || b === `${a}s` || b === `${a}es` || b === `${a.replace(/y$/, "ie")}s`;
};

/** What the records of an address are called, and whether it is the address of one of them. */
export function kindAt(path: string, objects: Set<string>): { kind: string; isOne: boolean } {
  const parts = path.split("/").filter(Boolean);
  const isPrefix = (one: string) => /^(api|rest|rpc|trpc|v\d+)$/i.test(one);
  const isObject = (one: string) =>
    objects.has(one) || /^\d+$|\d{3}|-\d|^[\da-f]{8}-[\da-f]{4}-/i.test(one);
  let isOne = false;
  while (parts.length > 1 && isObject(parts.at(-1) ?? "") && !isPrefix(parts.at(-2) ?? "")) {
    parts.pop();
    isOne = true;
  }
  return { kind: (parts.at(-1) ?? "data").replace(/\.\w+$/, ""), isOne };
}

/**
 * What a person would call a field: "pumps: name". The same field has the same name in a list of records, in the
 * answer about one of them, and beside another kind of records. An interface that is written anew may take it from
 * any of these.
 */
export function nameOf(way: Way, { kind, isOne }: { kind: string; isOne: boolean }, all: Way[]) {
  /** The records that a way goes through first: { pumps: [{ name }] }. */
  const recordsOf = (one: Way) => {
    const at = one.findIndex((part) => part === "[]" || part === "{}");
    if (isOne || at < 0 || one[at] === "{}" || at === one.length - 1) return undefined;
    const said = one.slice(0, at).filter((part) => !isAround(part));
    return { kind: said.at(-1) ?? kind, rest: one.slice(at + 1) };
  };
  const wordsOf = (one: Way) => {
    const parts = one.filter((part) => part !== "[]" && part !== "{}");
    while (parts.length > 1 && isAround(parts[0] ?? "")) parts.shift();
    return parts.join(".") || "value";
  };
  const records = recordsOf(way);
  if (records) return `${records.kind}: ${wordsOf(records.rest)}`;
  // What stands beside a list speaks of all of its records.
  if (all.some((one) => recordsOf(one)?.kind === kind)) return `all ${kind}: ${wordsOf(way)}`;
  const [first = ""] = way;
  return `${kind}: ${wordsOf(way.length > 1 && isOneOf(first, kind) ? way.slice(1) : way)}`;
}

/** In which ways a field with these values is changed, one after the other, until a page says something else. */
export function waysToChange(values: Set<string>, ids: Set<string>): How[] {
  const all = [...values].map((one) => JSON.parse(one) as Value).filter((one) => one !== "");
  const [first] = all;
  if (typeof first === "boolean") return ["flip", "same"];
  if (typeof first === "number") return ["more", "less"];
  const words = all.filter((one) => typeof one === "string");
  const isDay = words.length > 0 && words.every((one) => /^\d{4}-\d\d-\d\d/.test(one));
  if (isDay) return ["later", "sooner"];
  if (words.length < 2) return ["words"];
  // Something that names another record, and a word out of a few that the application knows.
  const isName = words.every((one) => ids.has(one));
  const isWord = words.length <= 12 && words.every((one) => /^[a-z][\w-]*$/i.test(one));
  return isName || isWord ? ["next", "same"] : ["words", "next"];
}

/** Whether a field is data at all. */
export const isData = (way: Way) =>
  !isId(way.findLast((one) => one !== "[]" && one !== "{}") ?? "");
