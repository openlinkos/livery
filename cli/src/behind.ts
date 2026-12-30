import { sha256 } from "./archive.ts";
import type { Explored } from "./explore.ts";
import type { FirstAnswer } from "./firsts.ts";
import type { Flow } from "./flows.ts";
import { paths, type Step } from "./project.ts";
import { count, list, timesIn } from "./say.ts";
import type { Summary } from "./summary.ts";
import { desktop, settled } from "./visit.ts";

/**
 * The lists of records behind an application, as its server gives them. The record keeps which lists there were, and
 * which names of their records stand in the interface. A comparison asks the server for the same lists again. A name
 * that is in none of them any more cannot stand in any interface, so what has this name says nothing of the new one.
 *
 * The comparison never takes this from the pages of now. A page that has lost a list does not ask for it any more, and
 * that would look like other data.
 */

/** A list as the record keeps it. */
export interface ListKept {
  /** What was asked for, from the start of the application: "api/pumps?state=all". */
  ask: string;
  /** Where in the answer the list stands: "data.items". Nothing when the answer is the list. */
  at: string;
  /** How many records it had. */
  many: number;
  /** Each record as one word that says nothing of it. */
  rows: string[];
  /** Names of its records that stand in the interface. */
  names: string[];
  /** Labels in the interface that say nothing but values of one record, such as "Pumps 3" for { name, many }. */
  labels: string[];
}

/** Lists that got other records while the record was made. */
export interface Moving {
  /** Where they come from, without what stands after a question mark: "api/visits". */
  paths: string[];
  /** The SHA-256 of the file with what they had at first. */
  sum: string;
}

/** What the record says of the data that was behind the application. */
export interface DataKept {
  /** Where the application ran. */
  from: string;
  lists: ListKept[];
  /** Files of the source that hold records themselves. */
  modules: string[];
  moving?: Moving;
}

/** Where the first answers of these lists are. */
export const firstsPath = `${paths.cache}/lists.json`;

/** What pages were given: the lists that were asked for, and files of the source with records in them. */
export interface Asked {
  lists: string[];
  modules: string[];
  /** What the server answered first. Of an interface that is compared nobody needs it. */
  first?: FirstAnswer[];
}

interface Row {
  /** The name by which somebody knows it, or its key when it has none. */
  id: string;
  /** What tells this record from the others of its list: its key, its name, addresses in it. */
  names: string[];
  /** Everything else that it says. */
  values: string[];
}
export interface List {
  ask: string;
  at: string;
  rows: Row[];
}

const isName =
  /^(_?id|key|slug|uuid|((user|host|file|display|full|nick)_?)?name|title|label|subject|e?mail)$/i;
const isKey = /^(_?id|key|slug|uuid)$/i;
const isWeb = /^https?:\/\//;
const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
/** More of one record than this nobody reads. */
const enough = 200;

function rowsOf(all: Record<string, unknown>[]): Row[] {
  const said = (value: unknown) =>
    typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
  /** What two records have in common, such as a state or a role, is the name of neither. */
  const fields = [...new Set(all.flatMap(Object.keys))].filter((field) => {
    if (!isName.test(field)) return false;
    const values = all.map((one) => said(one[field])).filter(Boolean);
    return new Set(values).size === values.length;
  });
  // Data that was filled in anew has other keys and the same names.
  fields.sort((one, other) => Number(isKey.test(one)) - Number(isKey.test(other)));
  return all.map((one) => {
    const [names, values] = [new Set<string>(), new Set<string>()];
    const own = fields.map((field) => said(one[field])).filter(Boolean);
    for (const name of own) names.add(name);
    const walk = (value: unknown, depth: number) => {
      if (values.size >= enough || depth > 4) return;
      const words = said(value);
      if (isWeb.test(words)) names.add(words);
      else if (words) values.add(words);
      else if (typeof value === "object" && value !== null)
        for (const it of Object.values(value)) walk(it, depth + 1);
    };
    walk(one, 0);
    return { id: own[0] ?? "", names: [...names], values: [...values] };
  });
}

/** The lists in an answer whose records have names. A list inside of a record belongs to that record. */
export function listsIn(ask: string, answer: unknown): List[] {
  const found: List[] = [];
  const walk = (value: unknown, way: string[]) => {
    if (Array.isArray(value)) {
      if (!value.every(isPlain)) return;
      const rows = rowsOf(value);
      if (rows.every((one) => one.id !== "")) found.push({ ask, at: way.join("."), rows });
    } else if (value === null) found.push({ ask, at: way.join("."), rows: [] });
    else if (isPlain(value) && way.length < 3)
      for (const [name, it] of Object.entries(value)) walk(it, [...way, name]);
  };
  walk(answer, []);
  return found;
}

/** Whether an answer has a list that is worth asking for again. */
export const hasList = (answer: unknown) => listsIn("", answer).some((one) => one.rows.length > 0);

/** Something in an address that nobody may keep. */
const isSecret = /[?&][^=&]*(token|secret|password|signature|auth(?!or)|api_?key)[^=&]*=/i;

/** An address as the record keeps it, so that it is found again when the application runs elsewhere. */
export function askOf(address: string, start: string): string | undefined {
  if (isSecret.test(address)) return undefined;
  const { origin, pathname, search } = new URL(address);
  const base = new URL(`${start.replace(/\/+$/, "")}/`);
  if (origin !== base.origin) return origin + pathname + search;
  return (
    (pathname.startsWith(base.pathname) ? pathname.slice(base.pathname.length) : pathname) + search
  );
}

/** How many answers are fetched before they are taken out of the page. */
const atOnce = 50;

/**
 * Asks the server for these lists, from inside the application, as whoever is signed in there. What it does not answer
 * is left out. It takes one page and a request for each list. `start` is the start of the application.
 */
export async function askFor(
  enter: Explored["enter"],
  start: string,
  all: string[],
): Promise<Map<string, unknown>> {
  const asks = [...new Set(all)];
  const found = new Map<string, unknown>();
  if (asks.length === 0) return found;
  // The server itself is asked, whatever the pages are given.
  const opened = await enter("/", desktop, { given: undefined });
  const { page } = opened;
  try {
    /** Some applications say with every request who is signed in. */
    const headers: Record<string, Record<string, string>> = {};
    page.on("request", (request) => {
      if (!["fetch", "xhr"].includes(request.resourceType())) return;
      const own = Object.entries(request.headers()).filter(([name]) =>
        /^(authorization$|x-)/.test(name),
      );
      const { origin } = new URL(request.url());
      headers[origin] = { ...headers[origin], ...Object.fromEntries(own) };
    });
    await page.reload({ waitUntil: "load" });
    await settled(page);
    for (let from = 0; from < asks.length; from += atOnce) {
      const answers = await page.evaluate(
        async ({ all, headers }) => {
          const found: { ask: string; answer: unknown }[] = [];
          const read = async ({ ask, url }: { ask: string; url: string }) => {
            const { origin } = new URL(url);
            // Another server can want the cookies, or refuse a request that brings them.
            const ways = ["same-origin", "include"] as const;
            for (const credentials of origin === location.origin ? ways.slice(0, 1) : ways) {
              const signal = AbortSignal.timeout(10_000);
              const own = { headers: headers[origin] ?? {}, signal, credentials };
              const answer = await fetch(url, own).catch(() => undefined);
              if (!answer?.ok) continue;
              found.push({ ask, answer: await answer.json() });
              return;
            }
          };
          const waiting = [...all];
          const work = async () => {
            for (let one = waiting.shift(); one; one = waiting.shift())
              await read(one).catch(() => undefined);
          };
          await Promise.all(Array.from({ length: 6 }, work));
          return found;
        },
        {
          all: asks
            .slice(from, from + atOnce)
            .map((ask) => ({ ask, url: new URL(ask, `${start}/`).href })),
          headers,
        },
      );
      for (const { ask, answer } of answers) found.set(ask, answer);
    }
    return found;
  } catch {
    // Then nobody knows what is behind it, and nothing is put down to that.
    return new Map();
  } finally {
    await opened.close();
  }
}

/** Whether a text has this name as whole words. Some languages have no spaces between words. */
const holds = (text: string, name: string) =>
  /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(name)
    ? name.length > 1 && text.includes(name)
    : timesIn(text, name) > 0;

/** Whether a label says nothing but what one record says: its name, or its name with its key or with a number. */
function isMadeOf(label: string, { names, values }: Row): boolean {
  if (!names.some((one) => holds(label, one))) return false;
  let left = label;
  for (const one of [...names, ...values].sort((a, b) => b.length - a.length))
    if (holds(left, one)) left = left.replaceAll(one, " ");
  return !/\p{L}/u.test(left);
}

const wordOf = (name: string) => sha256(Buffer.from(name)).slice(0, 8);

/** The texts of an interface in which a name can stand, and those of them that are labels. */
export interface Texts {
  labels: string[];
  /** Titles, names of buttons, addresses and the steps of flows. */
  others: string[];
}

/** What a step names: something to press, or a field and what is put into it. */
export const saidIn = (step: Step): string[] =>
  typeof step === "string"
    ? [step]
    : "key" in step
      ? []
      : "press" in step
        ? [step.press]
        : [step.fill, step.with];

/** Everything in an interface that is compared by its words. */
export function textsOf(
  { links, forms, submits, counts }: Pick<Summary, "links" | "forms" | "submits" | "counts">,
  flows: Flow[],
): Texts {
  const fields = forms.flatMap((one) => one.fields);
  return {
    labels: [
      ...fields.flatMap((one) => [one.label, ...(one.options ?? [])]),
      ...counts.map((one) => one.label),
      ...flows.flatMap(({ steps, onPhone = [], end }) => [
        ...[...steps, ...onPhone].flatMap(saidIn),
        ...(end.reads ?? []),
      ]),
    ],
    others: [
      ...Object.keys(links),
      ...forms.flatMap((one) => [one.title, one.button]),
      ...submits.flatMap((one) => [one.title, one.button, ...(one.effect?.sends ?? [])]),
      ...flows.flatMap(({ start, end }) => [start, end.at ?? "", ...(end.sends ?? [])]),
    ],
  };
}

/** Said at the end of a record, because whoever compares later has to have the same data. */
export function keepText({ from, lists, modules, moving }: DataKept): string {
  const some = lists
    .toSorted((one, other) => other.names.length - one.names.length)
    .slice(0, 2)
    .map((one) => `${nameOfList(one, lists)} with ${count(one.many, "record")}`);
  const where =
    lists.length > 0
      ? `It came from ${from}: ${count(lists.length, "list")}, such as ${list(some)}`
      : modules.length > 0
        ? `It stands in the source, in ${list(modules.slice(0, 3))}`
        : `The application ran at ${from}, and gave none of its data as a list that can be asked for again`;
  const others = moving
    ? ` ${movingText(moving.paths)} An application that writes down who signs in and what they open does that. livery compare gives the pages the records of before, from ${firstsPath}. That file is not for Git, so compare in this folder.`
    : "";
  return `Keep the data behind the application: livery compare needs the same as this record. ${where}.${others}`;
}

/** Which lists have moved while the application was opened again and again. */
export function movingText(paths: string[], most = 6): string {
  const names = paths.map((ask) => nameOfList({ ask, at: "" }));
  const some =
    names.length > most
      ? `${names.slice(0, most).join(", ")} and ${names.length - most} more`
      : list(names);
  return `${count(names.length, "address", "addresses")} gave other records after livery record had opened the pages than before: ${some}.`;
}

/** What the record keeps of these lists. Nothing of a record is kept but what the interface says anyway. */
export function listsKept(lists: List[], { labels, others }: Texts): ListKept[] {
  const all = [...labels, ...others.flatMap((one) => [one, plainAddress(one)])].join("\n");
  const known = [...new Set(labels)];
  return lists
    .filter((one) => one.rows.length > 0)
    .map(({ ask, at, rows }) => {
      const own = rows.map((row) => ({
        row,
        names: row.names.filter((one) => one.length > 1 && holds(all, one)),
      }));
      const said = own.filter((one) => one.names.length > 0);
      return {
        ask,
        at,
        many: rows.length,
        rows: rows.map((one) => wordOf(one.id)),
        // Those by which somebody knows them first, because the report shows the first ones.
        names: [
          ...new Set([
            ...said
              .map(({ row }) => row.id)
              .filter((id) => said.some((one) => one.names.includes(id))),
            ...said.flatMap((one) => one.names),
          ]),
        ],
        labels: known.filter((label) => said.some(({ row }) => isMadeOf(label, row))),
      };
    })
    .sort((one, other) => placeOf(one).localeCompare(placeOf(other)));
}

/** The same with what stands in some more texts. A record that has gone meanwhile stays as it was written down. */
export const withTexts = (kept: ListKept[], lists: List[], texts: Texts): ListKept[] => {
  const now = new Map(listsKept(lists, texts).map((one) => [placeOf(one), one]));
  const both = (one: string[], other: string[] = []) => [...new Set([...one, ...other])];
  return kept.map((one) => ({
    ...one,
    names: both(one.names, now.get(placeOf(one))?.names),
    labels: both(one.labels, now.get(placeOf(one))?.labels),
  }));
};

const placeOf = ({ ask, at }: Pick<ListKept, "ask" | "at">) => `${ask} ${at}`;
/** A list as the report calls it: "/api/pumps", and with its place where an answer has several. */
export const nameOfList = ({ ask, at }: Pick<ListKept, "ask" | "at">, all: ListKept[] = []) =>
  `${/^(\/|https?:)/.test(ask) ? "" : "/"}${ask}${all.filter((one) => one.ask === ask).length > 1 ? ` (${at})` : ""}`;

const plainAddress = (address: string) => {
  try {
    return decodeURIComponent(address);
  } catch {
    return address;
  }
};
const partsOf = (address: string) => plainAddress(address).split(/[/?&=]/);
/** An address on the web without what a link need not have, so that two ways to write it are one. */
const webOf = (address: string) => {
  try {
    const { origin, pathname } = new URL(address);
    return origin + pathname.replace(/\/$/, "");
  } catch {
    return address;
  }
};

/** A name that the interface before had from the data, and that the data has no more. */
export interface Gone {
  name: string;
  /** The list that had it, for the report. */
  list: string;
  /** The records of now in every list that had it. */
  now: Row[];
}

/** One list of the record beside the same list of now. */
interface Beside {
  kept: ListKept;
  now: List;
  /** How many of its records are there now. */
  still: number;
}

/** What is behind the application now, beside what was behind it when the record was made. */
export class Behind {
  readonly lists: Beside[];
  /** How many lists the record has. */
  readonly all: number;
  private readonly gone = new Map<string, Gone>();
  /** The names of the record, the longest first: in "Edit pump-10" stands "pump-10", and not "pump". */
  private readonly names: string[];
  /** Where the lists come from that get other records by themselves. */
  private readonly moving: string[];

  constructor(kept: ListKept[], lists: List[], moving: string[] = []) {
    this.moving = moving;
    const byPlace = new Map(lists.map((one) => [placeOf(one), one]));
    const there = new Set(
      lists.flatMap((one) => one.rows.flatMap((it) => [...it.names, ...it.values])),
    );
    const lost = new Set(kept.flatMap((one) => one.names).filter((one) => !there.has(one)));
    this.all = kept.length;
    this.lists = kept.flatMap((one) => {
      const now = byPlace.get(placeOf(one));
      // What belongs to a record that is not there is not there either, and says nothing of what other records have.
      if (!now || partsOf(one.ask).some((part) => lost.has(part))) return [];
      // Two records can have one name now. Then it is no name any more, and the record is there all the same.
      const words = new Set(
        now.rows.flatMap((row) => [...row.names, ...row.values].map((it) => wordOf(it))),
      );
      return [{ kept: one, now, still: one.rows.filter((it) => words.has(it)).length }];
    });
    const missing = ({ kept: { names } }: Beside) => names.filter((one) => lost.has(one)).length;
    // Of several lists that had a name, the one of these records itself has lost the most names.
    const sorted = this.lists.toSorted(
      (one, other) => missing(other) - missing(one) || one.kept.ask.length - other.kept.ask.length,
    );
    for (const { kept: one, now } of sorted)
      for (const name of one.names) {
        if (!lost.has(name)) continue;
        const known = this.gone.get(name);
        if (known) known.now.push(...now.rows);
        else this.gone.set(name, { name, list: nameOfList(one, kept), now: [...now.rows] });
      }
    this.names = [...new Set(kept.flatMap((one) => one.names))].sort((a, b) => b.length - a.length);
  }

  /** The names that the data has no more. */
  get missing(): string[] {
    return [...this.gone.keys()].sort();
  }

  /** Lists that lack a record that they had, those that lack the most first. */
  get others(): Beside[] {
    const lacks = ({ kept, still }: Beside) => kept.rows.length - still;
    return this.lists.filter((one) => lacks(one) > 0).sort((a, b) => lacks(b) - lacks(a));
  }

  /**
   * Whether it is other data altogether: a quarter of the lists or more has lost over half of its records. A list of
   * what has happened lately does that by itself, so one among many says nothing. One that did it while the record was
   * made does not count at all.
   */
  get isOther(): boolean {
    const stay = this.lists.filter(
      (one) => !this.moving.includes(one.kept.ask.split("?")[0] ?? ""),
    );
    const half = stay.filter(({ kept, still }) => still * 2 < kept.rows.length).length;
    return half > 0 && half * 4 >= stay.length;
  }

  /** Whether an address is that of a page of a record that is not there now. `shape` is the address with ":one". */
  isPageGone(address: string, shape: string): boolean {
    const parts = partsOf(address);
    return partsOf(shape).some((one, at) => one === ":one" && this.gone.has(parts[at] ?? ""));
  }

  /**
   * The record because of which this address is not there. One of the other addresses has to be the same one for a
   * record that the list has now, or for any object. Without that nobody knows whether the interface has lost it.
   */
  inAddress(target: string, others: string[]): Gone | undefined {
    const all = new Set(others.map(isWeb.test(target) ? webOf : plainAddress));
    return this.goneIn(target).find(
      (one) => isAllGone(one) || likeAddress(one, target).some((it) => all.has(it)),
    );
  }

  /** The record because of which this text is not there. One of the others has to be the same one for a record of now. */
  inText(text: string, others: string[]): Gone | undefined {
    const all = new Set(others);
    return this.namedIn(text).find(
      (one) =>
        isAllGone(one) ||
        one.now.some((row) => row.names.some((it) => all.has(text.replaceAll(one.name, it)))),
    );
  }

  /** The same for a label that says nothing but values of one record. One of the others has to be made in the same way. */
  inLabel(label: string, others: string[]): Gone | undefined {
    if (!this.lists.some((one) => one.kept.labels.includes(label))) return undefined;
    return this.namedIn(label).find(
      (one) => isAllGone(one) || others.some((it) => one.now.some((row) => isMadeOf(it, row))),
    );
  }

  /** The record because of which this request is not sent. The same has to be sent for a record that is there now. */
  inRequest(sent: string, isSent: (request: string) => boolean): Gone | undefined {
    const [, method = "", path = "", carried = ""] = /^(\w+) (\S+)(.*)$/.exec(sent) ?? [];
    return this.goneIn(path).find((one) =>
      likeAddress(one, path).some((it) => isSent(`${method} ${it}${carried}`)),
    );
  }

  /** The names in an address that the data does not have now. */
  private goneIn(target: string): Gone[] {
    return isWeb.test(target)
      ? [...this.gone.values()].filter((one) => webOf(one.name) === webOf(target))
      : partsOf(target).flatMap((one) => this.gone.get(one) ?? []);
  }

  /** The same for a text. What stands in a longer name of a record is no name by itself. */
  private namedIn(text: string): Gone[] {
    let left = text;
    return this.names.flatMap((name) => {
      if (!holds(left, name)) return [];
      left = left.replaceAll(name, " ");
      return this.gone.get(name) ?? [];
    });
  }
}

/**
 * Whether the lists that had a name are empty now. Then no interface can show the same for another record. A single
 * word can be one of the interface itself, so it proves nothing.
 */
const isAllGone = ({ name, now }: Gone) => now.length === 0 && !/^\p{L}+$/u.test(name);

/** An address for each record that the same list has now, and for any object at all. */
function likeAddress({ name, now }: Gone, target: string): string[] {
  const names = now.flatMap((row) => row.names);
  if (isWeb.test(target)) return names.filter((one) => isWeb.test(one)).map(webOf);
  const parts = plainAddress(target).split(/([/?&=])/);
  return [":one", ...names].map((one) => parts.map((it) => (it === name ? one : it)).join(""));
}
