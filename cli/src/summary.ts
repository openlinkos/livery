import type { FieldKind } from "./census.ts";
import type { Expected } from "./expected.ts";
import type { Fact, Facts } from "./facts.ts";
import type { Walked } from "./flows.ts";
import type { Gathered, Noughts, Order, Submit } from "./gather.ts";
import type { Held } from "./held.ts";
import type { Inventory } from "./inventory.ts";
import type { PageCount } from "./page.ts";
import { seenOn } from "./uses.ts";

/** A page without the names of objects, and the width: "/orders/:one 1440". */
export type Spot = string;
export const spotOf = (shape: string, width: number): Spot => `${shape} ${width}`;
export const shapeIn = (spot: Spot) => spot.slice(0, spot.lastIndexOf(" "));
export const widthIn = (spot: Spot) => Number(spot.slice(spot.lastIndexOf(" ") + 1));

export interface FieldKept {
  label: string;
  kind: FieldKind;
  required: boolean;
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
  /** Every text of a page. */
  words: Record<Spot, string[]>;
}

export interface Recorded extends Summary {
  /** The version of the command. */
  livery: string;
  on: string;
  /** Such as "Ledger 1.2.0", or "the interface" when it was made without Livery. */
  from: string;
  how: string;
  flows: (Walked & { sum: string })[];
  /** What was broken on purpose, and that it was noticed. */
  proof: string[];
  notLooked: Gathered["notLooked"];
  /** What was kept from the server while the record was made. */
  held: Held;
  names: Inventory;
  /** What the tests of the project expect. */
  expected?: Expected;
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
    (known.includes(`${parent}/:one`) && !known.includes(clean) ? `${parent}/:one` : clean);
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
  for (const { shape, width, kind, census, words: own } of places) {
    const spot = spotOf(shape, width);
    for (const { to, name } of census.links) lead(to, name, spot);
    if (kind === "page") words[spot] = [...new Set([...(words[spot] ?? []), ...own])];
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
      for (const { label, kind: type, required } of fields) {
        const same = kept.fields.find((one) => one.label === label);
        if (same) same.required ||= required;
        else kept.fields.push({ label, kind: type, required });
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
  for (const address of gathered.reached) lead(address, "");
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

/** Facts that are found by their words: every value of a column or of a term, on every page that says it. */
export function factsByWords(values: Summary["values"], words: Summary["words"]): Facts {
  const byLabel = new Map<string, Set<string>>();
  for (const one of values) {
    const own = one.values.filter((it) => /\d|\p{Lu}/u.test(it) && it.length > 2);
    if (own.length === 0) continue;
    byLabel.set(one.label, new Set([...(byLabel.get(one.label) ?? []), ...own]));
  }
  const text = new Map(
    Object.entries(words).map(([spot, all]) => [spot, ` ${all.join(" ")} `.replace(/\s+/g, " ")]),
  );
  const facts = [...byLabel].map(([label, own]): Fact => {
    const on = [...text].filter(([, all]) => {
      const there = [...own].filter((one) => all.includes(one)).length;
      return there * 2 >= Math.min(own.size, 4);
    });
    return { name: `text: ${label}`, words: on.map(([spot]) => spot).sort(), looks: [] };
  });
  return { facts, measured: [...text.keys()].sort(), notLooked: [] };
}
