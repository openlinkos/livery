import type { DataKept } from "./behind.ts";
import type { FieldKind } from "./census.ts";
import type { Expected } from "./expected.ts";
import { type Facts, spotsByWords } from "./facts.ts";
import type { Walked } from "./flows.ts";
import type { Gathered, Noughts, Order, Submit } from "./gather.ts";
import type { Held } from "./held.ts";
import type { Inventory } from "./inventory.ts";
import type { PageCount } from "./page.ts";
import type { Step } from "./project.ts";
import { timesIn } from "./say.ts";
import { seenOn } from "./uses.ts";
import type { Which } from "./which.ts";

/** A page without the names of objects, and the width: "/orders/:one 1440". */
export type Spot = string;
export const spotOf = (shape: string, width: number): Spot => `${shape} ${width}`;
export const shapeIn = (spot: Spot) => spot.slice(0, spot.lastIndexOf(" "));
export const shapesIn = (spots: Spot[]) => [...new Set(spots.map(shapeIn))];
export const widthIn = (spot: Spot) => Number(spot.slice(spot.lastIndexOf(" ") + 1));

export interface FieldKept {
  label: string;
  kind: FieldKind;
  required: boolean;
  /** The names of the boxes, when several of them are one field. */
  options?: string[];
}
export interface FormKept {
  title: string;
  button: string;
  on: Spot[];
  fields: FieldKept[];
  /** The field that has the focus when the form opens. */
  focus: string;
  /** It lies over a page. */
  over: boolean;
  /** Choices of it whose options were not all chosen, with the reason. Each can bring a field that nobody has seen. */
  untried?: { label: string; why: string }[];
}

/** What an interface does, put together from all its pages and states. Two of these are compared. */
export interface Summary {
  pages: string[];
  shapes: Record<string, string>;
  /** Every address to which something leads, with the pages where it does. */
  links: Record<string, { name: string; on: Spot[] }>;
  forms: FormKept[];
  submits: Omit<Submit, "chain">[];
  /** What people can do there, by the names of the capabilities. */
  can: Record<string, Spot[]>;
  counts: { label: string; on: Spot[] }[];
  noughts: Noughts[];
  orders: Order[];
  facts: Facts;
  /** Facts with a name on the page, for an application whose data cannot be reached. */
  values: { label: string; values: string[]; on: Spot }[];
  /** Every text of a page. On a page whose data is not known, each as often as it stands there. */
  words: Record<Spot, string[]>;
}

export interface Recorded extends Summary {
  /** The version of the command. */
  livery: string;
  on: string;
  /** Such as "Ledger 1.2.0", or "the interface that the project had" when it was made without Livery. */
  from: string;
  /** Which interface was looked at. A record of an earlier version does not say it. */
  which?: Which;
  /** Records that this one took the place of. */
  earlier?: { on: string; from: string }[];
  how: string;
  /** `way` are the steps, so that it can be said what was changed in them since. */
  flows: (Walked & { sum: string; way?: Step[] })[];
  /** What was broken on purpose, and that it was noticed. */
  proof: string[];
  notLooked: Gathered["notLooked"];
  /** What was kept from the server while the record was made. */
  held: Held;
  names: Inventory;
  /** What the tests of the project expect. */
  expected?: Expected;
  /** The lists that were behind the application. A record of an earlier version does not say it. */
  data?: DataKept;
}

/**
 * An address that is no page, such as that of a file, without the names of the objects that have a page: what one of
 * them has, all of them have. A short name can be a word of the address as well, so one with a digit in it is meant.
 */
function withoutObjects(path: string, shapes: Record<string, string>): string {
  const isObject = (part: string) =>
    /\d/.test(part) &&
    Object.entries(shapes).some(
      ([address, shape]) => shape.endsWith("/:one") && address.endsWith(`/${part}`),
    );
  return path
    .split("/")
    .map((one) => (one && isObject(one) ? ":one" : one))
    .join("/");
}

/** An address as somebody would say it, whatever object and whatever value it names. */
export function targetOf(address: string, shapes: Record<string, string>, known: string[]): string {
  if (/^mailto:|^tel:/.test(address)) return `${address.split(":")[0]}:…`;
  if (/^https?:/.test(address)) return address.replace(/[?#].*$/, "");
  const [path = "/", query = ""] = address.split("?");
  const clean = path.replace(/(.)\/$/, "$1");
  const parent = clean.replace(/\/[^/]*$/, "");
  // Objects that were not opened are known by those beside them that were.
  const shape =
    shapes[clean] ??
    (known.includes(`${parent}/:one`) && !known.includes(clean)
      ? `${parent}/:one`
      : withoutObjects(clean, shapes));
  const names = [...new URLSearchParams(query).keys()].sort().join("&");
  return names ? `${shape}?${names}` : shape;
}

/** The words of a name, without its numbers and signs: "Late 2" and "late" are one name. */
export const plain = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
/** A label can have its explanation behind it: "Remind" and "Remind. By e-mail, a week before" are one field. */
export function isSameLabel(one: string, other: string): boolean {
  const [a, b] = [plain(one) || one, plain(other) || other];
  return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
}

export function summaryOf(gathered: Gathered): Summary {
  const { places, shapes, submits } = gathered;
  const known = [...new Set(Object.values(shapes))];
  const links: Summary["links"] = {};
  const lead = (address: string, name: string, spot?: Spot) => {
    const target = targetOf(address, shapes, known);
    links[target] ??= { name, on: [] };
    const { on } = links[target];
    if (spot && !on.includes(spot)) on.push(spot);
  };
  const forms: FormKept[] = [];
  const counts: Summary["counts"] = [];
  const values: Summary["values"] = [];
  const words: Summary["words"] = {};
  const blind = spotsByWords(gathered.facts);
  for (const { shape, width, kind, census, words: own } of places) {
    const spot = spotOf(shape, width);
    for (const { to, name } of census.links) lead(to, name, spot);
    if (kind === "page") {
      const all = [...(words[spot] ?? []), ...own];
      words[spot] = blind.has(spot) ? all : [...new Set(all)];
    }
    const all = [...census.forms, undefined];
    for (const [at, form] of all.entries()) {
      const index = form ? at : -1;
      const fields = census.fields.filter((one) => one.form === index);
      if (fields.length === 0) continue;
      const title = form?.title ?? "";
      const button = form?.submit?.name ?? "";
      let kept = forms.find(
        (one) =>
          one.title === title &&
          one.button === button &&
          one.on.some((it) => shapeIn(it) === shape),
      );
      if (!kept) {
        const { focus = "", over = false } = form ?? {};
        kept = { title, button, on: [], fields: [], focus, over };
        forms.push(kept);
      }
      if (!kept.on.includes(spot)) kept.on.push(spot);
      for (const { label, kind: type, required, options } of fields) {
        const same = kept.fields.find((one) => one.label === label);
        if (same) same.required ||= required;
        else kept.fields.push({ label, kind: type, required, ...(options && { options }) });
      }
    }
    for (const { label } of census.counts) {
      const same = counts.find((one) => one.label === label);
      if (!same) counts.push({ label, on: [spot] });
      else if (!same.on.includes(spot)) same.on.push(spot);
    }
    for (const one of kind === "page" ? census.values : [])
      if (!values.some((it) => it.label === one.label && it.on === spot))
        values.push({ ...one, on: spot });
  }
  // A form says what it needs when it is sent empty, more often than with a mark in its source.
  for (const { shape, title, asks } of submits)
    for (const one of forms)
      if (one.title === title && one.on.some((it) => shapeIn(it) === shape))
        for (const field of one.fields) if (asks.includes(field.label)) field.required = true;
  for (const { title, button, label, shape, why } of gathered.untried)
    for (const one of forms)
      if (one.title === title && one.button === button)
        if (button || one.on.some((it) => shapeIn(it) === shape))
          // A form with a button is the same one on every page.
          one.untried = [...(one.untried ?? []), { label, why }];
  for (const { to } of gathered.reached) lead(to, "");
  const shapeAt = (address: string) => shapes[address] ?? address;
  const can = Object.fromEntries(
    [...seenOn(gathered)].map(([id, all]) => [
      id,
      [...new Set(all.map((one) => spotOf(shapeAt(one.address), one.width)))],
    ]),
  );
  return {
    pages: gathered.pages,
    shapes,
    links,
    forms,
    submits: submits.map(({ chain: _, ...one }) => one),
    can,
    counts,
    noughts: gathered.noughts,
    orders: gathered.orders,
    facts: gathered.facts,
    values,
    words,
  };
}

/** The names on every page, with those that come up when something is pressed there. */
export function namesOf({ places }: Gathered): Inventory {
  const at = (width: number) => {
    const pages: Record<string, PageCount> = {};
    for (const { shape, width: own, names } of places) {
      if (own !== width) continue;
      const known = pages[shape];
      if (!known) {
        pages[shape] = structuredClone(names);
        continue;
      }
      for (const kind of Object.keys(names) as (keyof PageCount)[]) {
        const has = new Set(known[kind]);
        known[kind].push(...names[kind].filter((one) => !has.has(one)));
      }
    }
    return pages;
  };
  return {
    pages: at(1440),
    phone: at(390),
    handlers: [],
    called: [],
    failed: [],
    questions: [],
    faults: [],
  };
}

/** What became of the values of a column or of a term, on a page whose data is not known. */
export interface Said {
  label: string;
  on: Spot;
  state: "there" | "gone" | "unsure";
  /** Pages that say most of them now. */
  now: Spot[];
  /** Why nobody can tell. */
  why?: string;
}

/**
 * Compares pages by their words alone. The same words can stand on a page several times, and then nobody knows which
 * of them has gone. The page says it still when it has the same label, or says the words as often as before.
 */
export function saidStill(before: Summary, after: Summary): Said[] {
  const textOf = ({ words }: Summary, spot: Spot) =>
    (words[spot] ?? []).join(" ").replace(/\s+/g, " ");
  const blind = spotsByWords(before.facts);
  const spots = Object.keys(after.words);
  return before.values.flatMap(({ label, values, on }): Said[] => {
    if (!blind.has(on)) return [];
    const own = [...new Set(values)].filter(
      (one) => /[\d\p{Lu}\p{Lo}]/u.test(one) && one.length > 2,
    );
    if (own.length === 0) return [];
    const isRestless = before.facts.restless?.[on]?.includes(label);
    const [old, now] = [textOf(before, on), textOf(after, on)];
    const all = isRestless ? [] : own.filter((one) => timesIn(old, one) > 0);
    const isMost = (some: string[]) => some.length * 2 >= all.length;
    if (all.length === 0)
      return [
        {
          label,
          on,
          state: "unsure",
          now: [],
          why: "these words are others each time the page is opened",
        },
      ];
    const same = after.values.filter((one) => one.on === on && plain(one.label) === plain(label));
    const isSaid = (one: string) =>
      same.some((it) => it.values.includes(one)) || timesIn(now, one) >= timesIn(old, one);
    if (isMost(all.filter(isSaid))) return [{ label, on, state: "there", now: [] }];
    if (isMost(all.filter((one) => timesIn(now, one) === 0))) {
      const others = spots.filter(
        (one) => one !== on && isMost(all.filter((it) => timesIn(textOf(after, one), it) > 0)),
      );
      return [{ label, on, state: "gone", now: others }];
    }
    return [
      {
        label,
        on,
        state: "unsure",
        now: [],
        why: "the same words stand elsewhere on the page too",
      },
    ];
  });
}
