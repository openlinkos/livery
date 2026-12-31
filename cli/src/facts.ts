import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page, Route } from "playwright";
import { sha256 } from "./archive.ts";
import { type Asked, askOf, hasList } from "./behind.ts";
import { type Census, type Read, readPage, takeCensus } from "./census.ts";
import {
  bend,
  type Change,
  type How,
  idsIn,
  isData,
  kindAt,
  type Leaf,
  leavesOf,
  listsCounted,
  longerBy,
  nameOf,
  type Way,
  waysToChange,
  withoutLanguage,
} from "./data.ts";
import type { Explored } from "./explore.ts";
import { openedIn, openedOther } from "./menus.ts";
import { timesIn } from "./say.ts";
import { Answers, alike, differing, type Kind, Restless, steady } from "./still.ts";
import type { Trace } from "./trace.ts";
import { type Device, settled, watched } from "./visit.ts";

/**
 * Finds which data can be read on which page. Every field of the data is changed, in memory and only for one look at
 * the page, and the page either says something else then or it does not. So nothing has to be known of how the
 * interface writes a sum or a day, and an interface that is written anew is measured in the same way.
 *
 * This holds only as long as nothing else changes between two looks. So a page gets the answers of its first look
 * again each time, with the same clock and the same luck. What is different all the same is left out, and what may
 * stand there is `unsure`.
 */

export interface Place {
  /** The address, for whoever opens it. */
  address: string;
  /** The same without the names of objects. */
  shape: string;
}

/** On which pages and widths a field is read, or only seen in a sign, a colour or a chart. */
export interface Fact {
  /** Such as `loans: title`. */
  name: string;
  /** A free text and a number can only be read as they are. A state can have other words on a page than in the data. */
  kind: "text" | "number" | "other";
  /** Where words follow from it. */
  words: string[];
  /** Those of them where it can be read itself. Elsewhere only something else is said that depends on it. */
  own: string[];
  looks: string[];
  /** Those of `words` where it stands in a menu or a list that has to be opened first. Only a comparison looks there. */
  pressed?: string[];
  /**
   * Of a number that could be read before: where nothing says it now and every other amount is said, such as that of
   * the day before, which is only there while it is another one than that of today.
   */
  comes?: string[];
  /** Of a number that can be read: a checksum of it and of the numbers beside it in the data, for each page there. */
  beside?: Record<string, string[]>;
  /** Nobody can tell there, because the page is another one each time, or breaks when the field is changed. */
  unsure: string[];
}

export interface Facts {
  /** Every field that was changed, also when no page shows it. */
  facts: Fact[];
  /** Which fields each page was given, by their places in `facts`. A record of an earlier version does not say it. */
  given?: Record<string, number[]>;
  /** Columns and terms that say something else each time, on pages whose data is not known. */
  restless?: Record<string, string[]>;
  /** Whether a part of the data came from a module of the source, which only a server for development hands out. */
  isInSource?: boolean;
  /** Pages at a width that were measured. In a comparison only those that the interface before had as well. */
  measured: string[];
  /** Why nothing or not everything could be measured. */
  notLooked: { what: string; why: string; on?: string }[];
}

/** The names of records and the values of every field, so that a later run changes a field in the same way. */
export interface Learned {
  ids: string[];
  objects: string[];
  values: Record<string, string[]>;
}
export const nothingLearned = (): Learned => ({ ids: [], objects: [], values: {} });

/** What an earlier run has measured on pages that are not measured again. */
interface Before {
  /** Of all pages of that run, also of those that are measured again now. */
  facts: Facts;
  learned: Learned;
  /** The pages that stay as they were. */
  pages: Place[];
}

export interface FactWishes {
  root: string;
  browser: Browser;
  /** Folders of styles. What they hold is no data of the project. */
  style: string[];
  pages: Place[];
  devices: Device[];
  enter: Explored["enter"];
  /** Keeps what a page would change from the server. */
  guard: Explored["guard"];
  /** The start of the application, such as http://localhost:3000. */
  url: string;
  workers: number;
  /** What the interface before showed. Each page is asked for that, and all pages for what is missing on one. */
  shown?: Facts | undefined;
  /** For a loop of the work: it says how far that is. */
  telling?: (what: string) => (done: number, waiting: number) => void;
  /** Writes down which files of the source run on each page. */
  trace?: Trace | undefined;
  earlier?: Before | undefined;
}

/** Does as many things at once as this, whoever asks for them. The others wait for a place. */
function atMost(places: number) {
  let left = places;
  const waiting: (() => void)[] = [];
  return async <Result>(work: () => Promise<Result>): Promise<Result> => {
    if (left > 0) left--;
    else await new Promise<void>((next) => waiting.push(next));
    try {
      return await work();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else left++;
    }
  };
}

/**
 * The file of the project that an address names. Before it can stand the base of the application, such as /app, so the
 * longest end of the address counts that is a file.
 */
function fileAt(root: string, path: string): string | undefined {
  const parts = path.split("/").filter(Boolean);
  return parts.map((_, at) => parts.slice(at).join("/")).find((one) => existsSync(join(root, one)));
}

/** The lists of records in the modules of the source that a page has loaded, by the path of the module. */
async function modulesOf(page: Page, root: string, style: string[]) {
  const urls = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((one) => one.name)
      .filter((one) => new URL(one).origin === location.origin),
  );
  const own = urls.filter((one) => {
    const path = decodeURIComponent(new URL(one).pathname);
    if (!/\.(m?[jt]sx?|json)$/.test(path) || /\/node_modules\//.test(path)) return false;
    const file = fileAt(root, path);
    return file !== undefined && !style.some((it) => file.startsWith(`${it}/`));
  });
  // A module that is loaded already gives the same objects again and does nothing a second time.
  const found = await page.evaluate(async (all) => {
    const plain = (value: unknown): boolean =>
      value === null ||
      ["string", "number", "boolean", "undefined"].includes(typeof value) ||
      (Array.isArray(value)
        ? value.every(plain)
        : typeof value === "object" &&
          Object.getPrototypeOf(value) === Object.prototype &&
          !("$$typeof" in value) &&
          Object.values(value).every(plain));
    const isRecord = (one: unknown) =>
      typeof one === "object" && one !== null && !Array.isArray(one) && Object.keys(one).length > 1;
    const found: { url: string; lists: Record<string, unknown> }[] = [];
    for (const url of all) {
      const given = (await import(/* @vite-ignore */ url).catch(() => ({}))) as object;
      const lists = Object.fromEntries(
        Object.entries(given).filter(
          ([, value]) =>
            Array.isArray(value) &&
            value.length > 0 &&
            value.length < 5000 &&
            value.every(isRecord) &&
            plain(value),
        ),
      );
      if (Object.keys(lists).length > 0) found.push({ url, lists });
    }
    return found;
  }, own);
  return found.map(({ url, lists }) => ({
    path: decodeURIComponent(new URL(url).pathname),
    value: lists as unknown,
  }));
}

/** Lets modules of the source change what they give away, before anything else has taken it. */
async function bendModules(page: Page, changes: Map<string, Change[]>) {
  for (const [at, own] of changes)
    await page.route(
      (url) => decodeURIComponent(url.pathname) === at,
      async (route: Route) => {
        if (route.request().method() !== "GET") return route.fallback();
        const answer = await route.fetch().catch(() => undefined);
        if (!answer?.ok()) return route.continue().catch(() => undefined);
        const text = await answer.text();
        const changing = `\nimport * as liveryOwn from ${JSON.stringify(route.request().url())};\nfor (const one of ${JSON.stringify(own)}) (${bend.toString()})(liveryOwn, one);\n`;
        return route.fulfill({ response: answer, body: text + changing });
      },
    );
}

/** One field of the data, wherever it comes from. */
interface Field {
  name: string;
  /** Is put behind its words, so that they are found in a page. All marks are of one length. */
  mark: string;
  hows: How[];
  known: string[];
}
/** Where a page got a field from. */
type Sources = { path: string; way: Way }[];
/** An answer or a module that a page was given, as far as it is needed to know its fields. */
interface Given {
  path: string;
  leaves: Leaf[];
}

/** What a page has shown of the fields that were tried on it: at all, and as it is in the data. */
interface Tried {
  shown: Set<string>;
  own: Set<string>;
}

/** All fields of an application, as far as they were seen until now. */
class Fields {
  private readonly values = new Map<string, Set<string>>();
  private readonly fields = new Map<string, Field>();
  private readonly ids = new Set<string>();
  /** Parts of an address that name an object. */
  private readonly objects = new Set<string>();
  /** Those that a page was given in this run. */
  readonly seen = new Set<string>();

  constructor(pages: Place[], learned: Learned) {
    for (const one of learned.ids) this.ids.add(one);
    for (const one of learned.objects) this.objects.add(one);
    for (const [name, all] of Object.entries(learned.values)) this.values.set(name, new Set(all));
    for (const { address, shape } of pages) {
      const parts = shape.split("/");
      for (const [at, part] of address.split("/").entries())
        if (part && part !== parts[at]) this.objects.add(decodeURIComponent(part));
    }
  }

  /** The names of records have to be known before the first field is named by them. */
  learn(given: Given[]) {
    for (const { leaves } of given)
      for (const id of idsIn(leaves)) {
        this.ids.add(id);
        this.objects.add(id);
      }
  }

  /** The fields that a page was given, and takes their values as known. */
  in(given: Given[]): Map<string, Sources> {
    const found = new Map<string, Sources>();
    for (const { path, leaves } of given) {
      const ways = leaves.map((one) => one.way);
      const kind = kindAt(path, this.objects);
      for (const { way, values } of leaves) {
        if (!isData(way)) continue;
        const name = nameOf(way, kind, ways);
        this.seen.add(name);
        const sources = found.get(name) ?? [];
        found.set(name, sources);
        if (!sources.some((one) => one.path === path && one.way.join() === way.join()))
          sources.push({ path, way });
        const known = this.values.get(name) ?? new Set();
        this.values.set(name, known);
        for (const one of values) known.add(one);
      }
    }
    return found;
  }

  get(name: string): Field {
    const known = this.fields.get(name);
    if (known) return known;
    // Which page was ready first must not decide how a field is changed.
    const values = new Set([...(this.values.get(name) ?? [])].sort());
    const field: Field = {
      name,
      mark: `qz${this.fields.size.toString(36).padStart(3, "0")}`,
      hows: waysToChange(values, this.ids),
      known: [...values],
    };
    this.fields.set(name, field);
    return field;
  }

  /** Gives each field that is known by now its mark, which decides by how much a number is changed. */
  number() {
    for (const name of [...this.values.keys()].sort()) this.get(name);
  }

  get learned(): Learned {
    return {
      ids: [...this.ids],
      objects: [...this.objects],
      values: Object.fromEntries([...this.values].map(([name, all]) => [name, [...all]])),
    };
  }
}

/**
 * In which of some looks each of these is changed: in exactly half of them, and no two in the same half. So what only
 * one of them does to a page can be told from what two do together, although many are changed at once: "either of the
 * two" is seen in more than half of the looks, and "both" in fewer.
 */
export function halvesFor(many: number): { looks: number; halves: Set<number>[] } {
  /** Every half of the first `looks` numbers that has the nought in it, which is every second one. */
  const halvesOf = (looks: number) => {
    const found: number[][] = [];
    const add = (some: number[], from: number) => {
      if (some.length === looks / 2) found.push(some);
      else for (let at = from; at < looks; at++) add([...some, at], at + 1);
    };
    add([0], 1);
    return found;
  };
  let looks = 4;
  while (halvesOf(looks).length * 2 < many) looks += 2;
  // Those that stand beside each other are nearly the same half. Far apart, no two looks have nearly the same changes.
  const all = halvesOf(looks);
  let step = Math.round(all.length * 0.38) || 1;
  const divides = (one: number, other: number): number =>
    other === 0 ? one : divides(other, one % other);
  while (divides(all.length, step) > 1) step++;
  const halves = all.flatMap((_, at) => {
    const half = all[(at * step) % all.length] as number[];
    return [
      new Set(half),
      // What is changed in no look of the first is changed in all of the second, so each look has as many.
      new Set(Array.from({ length: looks }, (_, at) => at).filter((at) => !half.includes(at))),
    ];
  });
  return { looks, halves: halves.slice(0, many) };
}

/** Single words and numbers that one page has more often than the other, with the way it goes. */
function wordsIn(pieces: string[]): string[] {
  const left = new Map<string, number>();
  for (const piece of pieces)
    for (const [word] of piece.slice(1).matchAll(/\d[\d.,:]*|\p{L}+/gu))
      left.set(word, (left.get(word) ?? 0) + (piece.startsWith("+") ? 1 : -1));
  return [...left].flatMap(([word, by]) => (by === 0 ? [] : [`${by > 0 ? "+" : "-"}${word}`]));
}

interface Look {
  read: Read;
  /** What the page reports as broken. */
  errors: string[];
}
/** Whether changed data has left the page without much of what it says, and not because it shows other records. */
const isBroken = (one: Look, before: Look) =>
  one.read.words.length * 3 < before.read.words.length * 2 &&
  one.errors.some((it) => !before.errors.includes(it));

/**
 * Whether a page says much less than before. Whoever has another role is told that this is not for them, and nothing
 * on such a page tells of the other fields that were changed with the role.
 */
const isShut = (one: Look, before: Look) =>
  one.read.words.length * 3 < before.read.words.length * 2;

export async function factsOf(
  wishes: FactWishes,
): Promise<{ facts: Facts; learned: Learned; asked: Asked }> {
  const { browser, root, style, pages, devices, url, workers, earlier } = wishes;
  const facts: Facts = { facts: [], given: {}, restless: {}, measured: [], notLooked: [] };
  const [first] = devices;
  const stays = earlier?.pages ?? [];
  const isStaying = new Set(stays.map((one) => one.shape));
  if (!first || pages.length + stays.length === 0)
    return { facts, learned: nothingLearned(), asked: { lists: [], modules: [] } };

  const storage = await wishes
    .enter((pages[0] ?? stays[0])?.address ?? "/", first)
    .then(async (opened) => {
      const kept = await opened.page.context().storageState();
      await opened.close();
      return kept;
    })
    .catch(() => undefined);
  const contextOf = async (device: Device) => {
    const context = await browser.newContext({
      viewport: { width: device.width, height: device.height },
      isMobile: device.phone,
      hasTouch: device.phone,
      reducedMotion: "reduce",
      ignoreHTTPSErrors: true,
      ...(storage && { storageState: storage }),
    });
    await wishes.guard(context);
    return context;
  };

  const free = atMost(workers);
  interface LookWishes {
    before?: (page: Page) => Promise<unknown>;
    after?: (page: Page) => Promise<unknown>;
  }
  /** Loads a page in a window of its own. Nothing when what stands at the address is no page. */
  const look = (place: Place, device: Device, { before, after }: LookWishes = {}) =>
    free(async (): Promise<Look | undefined> => {
      const context = await contextOf(device);
      try {
        const page = await context.newPage();
        const errors: string[] = [];
        const add = (words: string) =>
          errors.push(words.split("\n")[0]?.replace(/\d+/g, "0") ?? "");
        page.on("pageerror", (error) => add(error.message));
        page.on("console", (one) => {
          if (one.type() === "error" && !/^Failed to load resource/.test(one.text()))
            add(one.text());
        });
        await before?.(page);
        await watched(page);
        const followed = await wishes.trace?.follow(page, place.address);
        const answer = await page.goto(url + place.address, { waitUntil: "load", timeout: 30_000 });
        if (answer && !/html/.test(answer.headers()["content-type"] ?? "html")) return undefined;
        await settled(page);
        await after?.(page);
        const read = await page.evaluate(readPage, false);
        await followed?.();
        return { read, errors };
      } finally {
        await context.close();
      }
    });
  /** Lists that a page was given, by what was asked for without its time, and files of the source with data. */
  const lists = new Map<string, string>();
  const files = new Set<string>();
  /** Opens a page as it is now, and keeps what it was given. */
  const firstLook = async (place: Place, device: Device, now: number) => {
    const answers = new Answers();
    const modules: { path: string; value: unknown }[] = [];
    let went = "";
    const seen = await look(place, device, {
      before: async (page) => {
        await page.addInitScript(steady, { now, seed: 1 });
        answers.listen(page);
      },
      after: async (page) => {
        await answers.done();
        went = page.url();
        modules.push(...(await modulesOf(page, root, style)));
        if (modules.length > 0) facts.isInSource = true;
      },
    });
    for (const { ask, value } of answers.data) {
      const kept = ask && hasList(value) && askOf(ask, url);
      if (kept) lists.set(alike(kept), kept);
    }
    for (const { path } of modules) files.add(fileAt(root, path) ?? path);
    const given = [...answers.data, ...modules].map(
      ({ path, value }): Given => ({ path, leaves: withoutLanguage(leavesOf(value)) }),
    );
    return seen && { answers, modules, given, went };
  };

  // All names of records and all values first, so that a field is changed in the same way on every page.
  const fields = new Fields([...pages, ...stays], earlier?.learned ?? nothingLearned());
  const scouted: Given[] = [];
  await inTurn(pages, workers, async (place) => {
    const seen = await firstLook(place, first, Date.now()).catch(() => undefined);
    scouted.push(...(seen?.given ?? []));
  });
  fields.learn(scouted);
  fields.in(scouted);
  fields.number();

  const found = new Map<
    string,
    Record<"words" | "own" | "looks" | "pressed" | "unsure" | "comes", Set<string>>
  >();
  const of = (name: string) => {
    const known = found.get(name) ?? {
      words: new Set(),
      own: new Set(),
      looks: new Set(),
      pressed: new Set(),
      unsure: new Set(),
      comes: new Set(),
    };
    found.set(name, known);
    return known;
  };
  const givenAt = new Map<string, Set<string>>();
  /** The checksums of numbers and those beside them, by the field and the place. */
  const besides = new Map<string, Record<string, string[]>>();
  /** Fields without whose value a page is another one, such as the role of a person. They are changed by themselves. */
  const shutting = new Set<string>();
  /** Fields that do the same as another one, such as two of which each takes an area from the menu. Together with others nobody can tell whose work it is. */
  const doubled = new Set<string>();
  /** What each page showed in the interface before. Only of this somebody wants to know where it is now. */
  const wasShown = new Map<string, Fact[]>();
  for (const one of wishes.shown?.facts ?? [])
    for (const spot of new Set([...one.words, ...one.looks]))
      wasShown.set(spot, [...(wasShown.get(spot) ?? []), one]);
  /** What could be read itself at a place is only found there when it can be read itself now. */
  const missingAt = (spot: string) =>
    (wasShown.get(spot) ?? [])
      .filter(({ name, own }) => {
        const now = of(name);
        return own.includes(spot)
          ? !now.own.has(spot) && !now.comes.has(spot)
          : ![now.words, now.looks].some((all) => all.has(spot));
      })
      .map((one) => one.name);

  const missing = () => new Set([...wasShown.keys()].flatMap(missingAt));
  /** What an earlier run has asked all pages for. The pages that stay need not be asked for it again. */
  let isAsked = new Set<string>();
  if (earlier) {
    const { facts: known, given = {}, restless = {}, measured, notLooked } = earlier.facts;
    const kinds = ["words", "own", "looks", "pressed", "unsure", "comes"] as const;
    const each = (work: (one: Fact, kind: (typeof kinds)[number], spot: string) => void) => {
      for (const one of known)
        for (const kind of kinds) for (const spot of one[kind] ?? []) work(one, kind, spot);
    };
    each(({ name }, kind, spot) => of(name)[kind].add(spot));
    isAsked = missing();
    const stands = (spot: string) => isStaying.has(shapeIn(spot));
    each(({ name }, kind, spot) => {
      if (!stands(spot)) of(name)[kind].delete(spot);
    });
    for (const [spot, all] of Object.entries(given).filter(([spot]) => stands(spot)))
      givenAt.set(spot, new Set(all.map((at) => known[at]?.name ?? "")));
    facts.restless = Object.fromEntries(Object.entries(restless).filter(([spot]) => stands(spot)));
    facts.measured.push(...measured.filter(stands));
    if (earlier.facts.isInSource) facts.isInSource = true;
    const isOpen = new Set(stays.map((one) => one.address));
    facts.notLooked.push(...notLooked.filter(({ on }) => on && isOpen.has(on)));
  }

  const pathIn = (address: string) => new URL(address, url).pathname.replace(/\/$/, "");
  const isAt = (went: string, address: string) => pathIn(went) === pathIn(url + address);
  const failed = new Set<string>();
  /** Pages at a width that lead to another one, which shows the same whoever comes from where. */
  const leadsTo = new Map<string, string>();

  const asked = wishes.shown && new Set(wishes.shown.measured);
  const isMeasured = (spot: string) => {
    if (!asked || asked.has(spot)) facts.measured.push(spot);
  };
  /** Gives an address that leads to another page what that page shows. */
  const takeOver = () => {
    for (const [spot, target] of leadsTo) {
      if (failed.has(target)) failed.add(spot);
      givenAt.set(spot, givenAt.get(target) ?? new Set());
      for (const one of found.values())
        for (const all of Object.values(one)) if (all.has(target)) all.add(spot);
    }
  };

  /** Tries every field that the page is given, or only some of them. With `isSingle` each is changed by itself. */
  const measure = async (
    place: Place,
    device: Device,
    only?: string[],
    isSingle = false,
  ): Promise<Tried | undefined> => {
    const spot = placeOf(place, device);
    // So late in a minute that no other one begins while the page is loaded.
    const now = Math.min(Date.now(), Math.floor(Date.now() / 60_000) * 60_000 + 50_000);
    const seen = await firstLook(place, device, now);
    if (!seen) return;
    const { answers, modules, went } = seen;
    // An address can lead on to another page, such as that for signing in for somebody who has done so.
    const target = [...pages, ...stays].find(
      ({ address }) => address !== place.address && isAt(went, address),
    );
    if (target && !isAt(went, place.address)) {
      isMeasured(spot);
      leadsTo.set(spot, placeOf(target, device));
      return;
    }
    const sources = fields.in(seen.given);
    const isModule = new Set(modules.map((one) => one.path));
    const given = givenAt.get(spot) ?? new Set();
    givenAt.set(spot, given);
    for (const name of sources.keys()) given.add(name);
    isMeasured(spot);
    const here = [...sources.keys()]
      .filter((name) => !only || only.includes(name))
      .sort()
      .map((name) => fields.get(name));
    if (here.length === 0) return { shown: new Set(), own: new Set() };

    /** The numbers that stand in one record with this field, and those of the field alone. */
    const numbersOf = ({ name }: Field) => {
      const numbers = (all: Set<string>) =>
        [...all].map((one) => JSON.parse(one)).filter((one) => typeof one === "number");
      const all = (sources.get(name) ?? []).map(({ path, way }) => {
        const { leaves = [] } = seen.given.find((one) => one.path === path) ?? {};
        const record = way.slice(0, -1).join("\n");
        const near = leaves.filter((one) => one.way.slice(0, -1).join("\n") === record);
        return {
          own: near
            .filter((one) => one.way.at(-1) === way.at(-1))
            .flatMap((it) => numbers(it.values)),
          beside: near
            .map((one) => [one.way.at(-1), ...numbers(one.values).sort((a, b) => a - b)])
            .filter((one) => one.length > 1),
        };
      });
      const text = JSON.stringify(all.map((one) => one.beside).sort());
      return { own: all.flatMap((one) => one.own), sum: sha256(Buffer.from(text)).slice(0, 8) };
    };
    for (const one of here) {
      if (one.hows[0] !== "more") continue;
      const all = besides.get(one.name) ?? {};
      besides.set(one.name, all);
      all[spot] = [...new Set([...(all[spot] ?? []), numbersOf(one).sum])].sort();
    }

    /** The page once more, with some fields changed. */
    const again = async (
      changes: { field: Field; how: How }[],
      seed = 1,
      inAnswers = new Map<string, Change[]>(),
      after?: (page: Page) => Promise<unknown>,
    ): Promise<Look> => {
      const inModules = new Map<string, Change[]>();
      for (const { field, how } of changes)
        for (const { path, way } of sources.get(field.name) ?? []) {
          const into = isModule.has(path) ? inModules : inAnswers;
          const { mark, known } = field;
          into.set(path, [...(into.get(path) ?? []), { way, how, mark, known }]);
        }
      const seen = await look(place, device, {
        before: async (page) => {
          await page.addInitScript(steady, { now, seed });
          await answers.give(page, inAnswers);
          await bendModules(page, inModules);
        },
        ...(after && { after }),
      });
      if (!seen) throw new Error("the page is no page any more");
      return seen;
    };

    // What is different without any change: whatever happens, and what follows from another luck.
    // One after the other, because two that begin at the same moment can have the same luck.
    let base = await again([]);
    const [same, other] = await Promise.all([again([]), again([], 2)]);
    const isAlike = (one: Look, two: Look) =>
      (["words", "looks"] as const).every(
        (kind) => differing(one.read, two.read, kind).length === 0,
      );
    if (!isAlike(base, same)) {
      // On a machine with much to do the first look can have come too early. Three others that are alike say so.
      const more = [await again([]), await again([])];
      if (more.every((one) => isAlike(one, same))) base = same;
    }
    const restless = { words: new Restless("words"), looks: new Restless("looks") };
    const chance = { words: new Restless("words"), looks: new Restless("looks") };
    for (const kind of ["words", "looks"] as const) {
      restless[kind].add(base.read, same.read);
      chance[kind].add(base.read, other.read);
    }
    interface Changed {
      /** What is different, where the page stands still. */
      pieces: string[];
      /** The same at restless places, by the words around what moves. */
      around: string[];
      /** Something else was drawn by chance. That can come from the change or not. */
      isMaybe: boolean;
    }
    const changeOf = ({ read }: Look, kind: Kind): Changed => {
      const [moving, drawn] = [restless[kind], chance[kind]];
      const pieces = differing(base.read, read, kind, [moving, drawn]);
      // Words that stay whatever is drawn have changed for a reason.
      const around = [...moving.brokenIn(read), ...drawn.brokenIn(read)];
      const isMaybe =
        pieces.length + around.length === 0 &&
        differing(base.read, read, kind, [moving]).length > 0;
      return { pieces, around, isMaybe };
    };
    // Where a part comes and goes by itself, a page says less by chance too.
    const isOther = (one: Look) => !restless.words.isOpen && isShut(one, base);
    const isDifferent = ({ pieces, around }: Changed) => pieces.length + around.length > 0;

    // Two fields can hide each other when both are changed alike, such as two moments of which the later one counts.
    // So of those that are changed in the same ways every other one begins with the second way.
    const alike = new Map<string, number>();
    const sides = new Map(
      here.map((one) => {
        const ways = one.hows.join();
        const at = alike.get(ways) ?? 0;
        alike.set(ways, at + 1);
        return [one, at % 2] as const;
      }),
    );
    const [read, looks, unsure] = [new Set<Field>(), new Set<Field>(), new Set<Field>()];
    /** Those that can be read themselves. Another page of the same shape can have shown it already. */
    const own = new Set<Field>(isSingle ? [] : here.filter(({ name }) => of(name).own.has(spot)));
    const triedOf = (shown: Field[]): Tried => ({
      shown: new Set(shown.map((one) => one.name)),
      own: new Set([...own].map((one) => one.name)),
    });
    /**
     * A page says some values in words of its own, such as "Active" for "active" in another language. That it shows a
     * value nobody knows as it is does not mean that somebody can read it there.
     */
    const inBase = base.read.words.join("\n").toLowerCase();
    const isTranslated = ({ known }: Field) => {
      const values = known.map((one) => JSON.parse(one)).filter((one) => one !== "");
      return (
        values.length > 0 &&
        values.length <= 12 &&
        values.every((one) => typeof one === "string" && /^[a-z][a-z0-9_.-]*$/.test(one)) &&
        !values.some((one) => timesIn(inBase, one) > 0)
      );
    };

    // All free texts at once: each has a mark of its own.
    const findMarks = async (some: Field[]): Promise<void> => {
      if (some.length === 0) return;
      const marked = await again(some.map((field) => ({ field, how: "words" })));
      if (isOther(marked)) {
        if (some.length > 1) {
          await inHalves(some, findMarks);
          return;
        }
        for (const { name } of some) shutting.add(name);
      }
      const text = marked.read.words.join("\n").toLowerCase();
      for (const one of some)
        if (text.includes(one.mark)) {
          read.add(one);
          if (!isTranslated(one)) own.add(one);
        }
    };
    /** The names of the objects in the address. When such a name is another one, the page is of nothing. */
    const objects = new Set(
      place.address
        .split("/")
        .filter(Boolean)
        .map((one) => JSON.stringify(decodeURIComponent(one))),
    );
    /** What is better changed by itself, because with others it would stand in their way. */
    const isApart = ({ name, known }: Field) =>
      shutting.has(name) || doubled.has(name) || known.some((one) => objects.has(one));
    const marks = isSingle ? [] : here.filter((one) => one.hows[0] === "words" && !own.has(one));
    await findMarks(marks.filter((one) => !isApart(one)));

    /** A mark is found wherever it stands. Anything else can stand in a restless part without anybody knowing. */
    const isMarked = ({ hows }: Field) => hows[0] === "words";
    const isHidden = (field: Field) => !isMarked(field) && restless.words.isOpen;
    const howOf = (field: Field, turn: number) => {
      const isTurned = !isMarked(field) && field.hows.length > 1;
      return field.hows[isTurned ? (turn + (sides.get(field) ?? 0)) % 2 : turn] as How;
    };
    /** Whether the value itself has changed on the page, and not only something that is said because of it. */
    const isSaid = (field: Field, how: How, { read }: Look, { pieces, around }: Changed) => {
      const { known, mark } = field;
      const at = (one: Read) =>
        around.flatMap((it) => [restless.words.textAt(one, it), chance.words.textAt(one, it)]);
      const textsOf = (sign: string, one: Read) =>
        [...pieces.filter((it) => it.startsWith(sign)).map((it) => it.slice(1)), ...at(one)]
          .join("\n")
          .toLowerCase();
      const [came, went] = [textsOf("+", read), textsOf("-", base.read)];
      if (how === "flip") return false;
      if (how === "words") return came.includes(mark) && !isTranslated(field);
      // A number that only comes with another amount has not stood there: "1 to 100 of 124" of a list with 90.
      if (how !== "next" && how !== "same") return /\d/.test(went);
      const values = known.map((one) => String(JSON.parse(one)).toLowerCase());
      return [came, went].every((text) => values.some((one) => one && timesIn(text, one) > 0));
    };
    /** Changes one field alone, and once more when the page says something else, because that can be by chance. */
    const alone = async (field: Field, turn: number) => {
      const how = howOf(field, turn);
      const one = await again([{ field, how }]);
      if (isBroken(one, base)) {
        unsure.add(field);
        return;
      }
      if (isOther(one) && shutting.has(field.name)) {
        // It has done that on another page, so once is enough.
        read.add(field);
        if (isSaid(field, how, one, changeOf(one, "words"))) own.add(field);
        return;
      }
      if (isOther(one)) shutting.add(field.name);
      const kinds = ["words", "looks"] as const;
      if (kinds.some((kind) => isDifferent(changeOf(one, kind)))) {
        const twice = await again([{ field, how }]);
        if (kinds.some((kind) => changeOf(one, kind).around.length > 0)) {
          // What moves can move further than it did in the first looks.
          const still = await again([]);
          for (const kind of kinds) restless[kind].add(base.read, still.read);
        }
        for (const [kind, into] of [
          ["words", read],
          ["looks", looks],
        ] as const) {
          const [first, second] = [changeOf(one, kind), changeOf(twice, kind)];
          // What was there only once has come by itself, and says nothing of the field.
          const both = (it: "pieces" | "around") =>
            first[it].filter((piece) => second[it].includes(piece));
          const twiceSaid = { pieces: both("pieces"), around: both("around"), isMaybe: false };
          if (isDifferent(twiceSaid)) {
            into.add(field);
            if (kind === "words" && isSaid(field, how, one, twiceSaid)) own.add(field);
          } else if (isDifferent(first) && isDifferent(second)) unsure.add(field);
        }
      }
      const isMaybe = !isMarked(field) && changeOf(one, "words").isMaybe;
      if (!read.has(field) && (isMaybe || isHidden(field))) unsure.add(field);
    };
    if (isSingle) {
      // Twice the same is no chance. What cannot be told is no proof against it.
      for (const turn of [0, 1])
        await inTurn(
          here.filter((one) => one.hows[turn] && !own.has(one)),
          workers,
          (one) => alone(one, turn),
        );
      return triedOf([...read, ...looks, ...unsure]);
    }
    /** Changes many at once. When nothing is different then, none of them is shown. */
    const isWithout = async (some: Field[], turn: number): Promise<boolean> => {
      const all = await again(some.map((field) => ({ field, how: howOf(field, turn) })));
      const changes = [changeOf(all, "words"), changeOf(all, "looks")];
      if (changes.some((one) => isDifferent(one) || one.isMaybe)) return false;
      for (const one of some) if (isHidden(one)) unsure.add(one);
      return true;
    };
    const search = async (some: Field[], turn: number): Promise<void> => {
      const [only] = some;
      if (!only) return;
      if (some.length === 1) return alone(only, turn);
      if (!(await isWithout(some, turn))) await inHalves(some, (half) => search(half, turn));
    };
    /** Which of these make another page of it, each by itself. */
    const shuttingIn = async (some: Field[], turn: number): Promise<Field[]> => {
      if (some.length === 0) return [];
      const all = await again(some.map((field) => ({ field, how: howOf(field, turn) })));
      if (!isOther(all)) return [];
      if (some.length === 1) return some;
      const found: Field[] = [];
      await inHalves(some, async (half) => {
        found.push(...(await shuttingIn(half, turn)));
      });
      return found;
    };
    const isSeen = (one: Field) => read.has(one) || looks.has(one);
    /**
     * Changes each of these in half of some looks, and takes what is different in just these looks for its work. That
     * is four looks or more in which it has to be there, and as many in which it must not. It gives back those of
     * which nothing was found, and those that have to be changed by themselves.
     */
    const atOnce = async (
      all: Field[],
      turn: number,
      round: number,
      suspects: Map<string, Field[]>,
    ): Promise<{ open: Field[]; single: Field[] }> => {
      // Others are changed together each time.
      const some = all.map((_, at) => all[(at + round * 7) % all.length] as Field);
      const { looks: many, halves } = halvesFor(some.length);
      const halfOf = new Map(some.map((field, at) => [field, halves[at] ?? new Set<number>()]));
      const seen = await Promise.all(
        Array.from({ length: many }, (_, look) =>
          again(
            some
              .filter((field) => halfOf.get(field)?.has(look))
              .map((field) => ({ field, how: howOf(field, turn) })),
          ),
        ),
      );
      const isWithin = (field: Field, looks: Set<number>) =>
        [...(halfOf.get(field) ?? [])].every((look) => looks.has(look));
      const shut = new Set(seen.flatMap((one, at) => (isOther(one) ? [at] : [])));
      if (shut.size > 0) {
        // It is one of those that were changed in no other look than these.
        const near = some.filter((one) => isWithin(one, shut));
        const found = await shuttingIn(near, turn);
        for (const { name } of found) shutting.add(name);
        if (found.length > 0)
          return { open: some.filter((one) => !found.includes(one)), single: found };
      }
      /** In which looks each piece is another one. */
      const whenOf = (piecesOf: (one: Look) => string[]) => {
        const when = new Map<string, Set<number>>();
        for (const [look, one] of seen.entries())
          for (const piece of piecesOf(one))
            when.set(piece, (when.get(piece) ?? new Set()).add(look));
        return [...when];
      };
      const words = whenOf((one) => {
        const { pieces, around } = changeOf(one, "words");
        return [...pieces, ...around.map((it) => `~${it}`)];
      });
      const numbers = whenOf((one) => wordsIn(changeOf(one, "words").pieces));
      const signs = whenOf((one) => {
        const { pieces, around } = changeOf(one, "looks");
        return [...pieces, ...around];
      });
      const single = new Set<Field>();
      for (const field of some) {
        const half = halfOf.get(field) ?? new Set();
        const ownOf = (all: [string, Set<number>][]) =>
          all
            .filter(([, when]) => when.size === half.size && isWithin(field, when))
            .map(([piece]) => piece);
        const pieces = ownOf(words);
        const said = ownOf(numbers);
        const told = [...pieces, ...said];
        const isNumber = (sign: string) =>
          told.some((one) => one.startsWith(sign) && /\d/.test(one));
        // A "1" stands in many places, and one less can fall together with this field by chance. A number that has
        // changed is gone, and another one is there. When only one of the two is seen, the field is changed by itself.
        const isAmount = ["more", "less", "later", "sooner"].includes(howOf(field, turn));
        if (isAmount && isNumber("-") !== isNumber("+")) {
          if (told.some((one) => !/^[-+]\d+$/.test(one))) read.add(field);
          single.add(field);
          continue;
        }
        if (told.length > 0) read.add(field);
        else if (ownOf(signs).length > 0) looks.add(field);
        const isValue = (pieces: string[]) =>
          isSaid(field, howOf(field, turn), seen[[...half][0] ?? 0] as Look, {
            pieces: pieces.filter((it) => !it.startsWith("~")),
            around: pieces.filter((it) => it.startsWith("~")).map((it) => it.slice(1)),
            isMaybe: false,
          });
        if (!isSeen(field)) continue;
        if (isValue(pieces) || isValue(said)) {
          own.add(field);
          continue;
        }
        // Words can be gone by what others do as well, or only be there while another field is not changed.
        const unclear = words
          .filter(([, when]) => isWithin(field, when) || [...when].every((it) => half.has(it)))
          .map(([piece]) => piece);
        if (read.has(field) ? isValue(unclear) : unclear.length > 0) single.add(field);
      }
      // What two fields do each by itself is there in more looks than one of them is changed in, and what they only do
      // together in fewer. The one that hides another is left out the next time.
      const pieces = [...words, ...signs];
      // What is not there any more was the work of one that is left out now.
      for (const piece of [...suspects.keys()])
        if (!pieces.some(([it]) => it === piece)) suspects.delete(piece);
      for (const [piece, when] of pieces) {
        const near = some.filter((one) => isWithin(one, when));
        const known = near.filter(isSeen);
        const told = new Set(known.flatMap((one) => [...(halfOf.get(one) ?? [])]));
        if (told.size === when.size) {
          suspects.delete(piece);
          continue;
        }
        // Whoever does it was changed in each of its looks, this time and the times before. When there is nobody, it
        // was hidden in some looks by what another one did, and in those where it is to be seen it was changed.
        const isOf = (one: Field) => [...when].every((look) => halfOf.get(one)?.has(look));
        const all =
          near.length > 0 || some.some((one) => isSeen(one) && isOf(one))
            ? near
            : some.filter(isOf);
        const others = all.filter(
          (one) => !isSeen(one) && (suspects.get(piece)?.includes(one) ?? true),
        );
        suspects.set(piece, others);
        if (others.length <= 4) for (const one of others) single.add(one);
      }
      return {
        open: some.filter((one) => !isSeen(one) && !single.has(one)),
        single: [...single],
      };
    };
    /** The value of these could not be read among the others in the first way. */
    const later: Field[] = [];
    for (const turn of [0, 1]) {
      const left = here
        .filter((one) => one.hows[turn] && !own.has(one))
        // What can only be on or off is never read itself, so that it says something is enough.
        .filter((one) => turn === 0 || !read.has(one) || !one.hows.includes("flip"))
        // Others stand together the second time.
        .sort((one, two) => (turn === 0 ? 0 : (sides.get(one) ?? 0) - (sides.get(two) ?? 0)));
      const single = left.filter(isApart);
      let open = left.filter((one) => !single.includes(one));
      /** Who can have done what nobody is known for, by what is different. */
      const suspects = new Map<string, Field[]>();
      // Most of what a page is given it does not show, and one look says so of all of it.
      if (turn > 0 && open.length > 3 && (await isWithout(open, turn))) open = [];
      for (let round = 0; round < 6 && open.length > 3; round++) {
        const many = open.length;
        const found = await atOnce(open, turn, round, suspects);
        open = found.open;
        // What has done something and not said its value is changed in another way the second time.
        const isLater = (one: Field) => turn === 0 && isSeen(one) && one.hows[1] !== undefined;
        for (const one of found.single) (isLater(one) ? later : single).push(one);
        const near = new Set([...suspects.values()].flat());
        const far = open.filter((one) => !near.has(one));
        if (far.length > 0 && (await isWithout(far, turn)))
          open = open.filter((one) => near.has(one));
        // So many do the same that it is in every look. Halves of halves tell them apart sooner.
        else if (round > 0 && open.length * 3 > many * 2) break;
      }
      const isKnown = new Set(single.filter(isSeen));
      await Promise.all([search(open, turn), inTurn(single, workers, (one) => alone(one, turn))]);
      for (const one of single) if (isSeen(one) && !isKnown.has(one)) doubled.add(one.name);
    }
    await inTurn(
      later.filter((one) => !own.has(one)),
      workers,
      (one) => alone(one, 0),
    );
    // Another interface can count the records of a list itself, where this one takes the number that comes with them.
    if (wishes.shown)
      await inTurn(
        here.filter((one) => one.hows[0] === "more" && !own.has(one)),
        workers,
        async (field) => {
          const lists = new Map<string, Change[]>();
          const numbers = new Set<number>();
          /** Another number of the same answer is as large, and nobody can tell which one is counted there. */
          let isShared = false;
          for (const { path, way } of sources.get(field.name) ?? [])
            for (const { value } of answers.data.filter((one) => one.path === path))
              for (const list of listsCounted(value, way)) {
                numbers.add(list.many);
                isShared ||=
                  leavesOf(value).filter((one) => one.values.has(String(list.many))).length > 1;
                const change: Change = {
                  way: list.way,
                  how: "longer",
                  mark: String(longerBy),
                  known: [],
                };
                lists.set(path, [...(lists.get(path) ?? []), change]);
              }
          if (lists.size === 0) return;
          const { pieces } = changeOf(await again([], 1, lists), "words");
          const has = (sign: string, many: number) =>
            pieces.some((one) => one.startsWith(sign) && timesIn(one.slice(1), String(many)) > 0);
          if (![...numbers].some((many) => has("-", many) && has("+", many + longerBy))) return;
          if (isShared) unsure.add(field);
          else {
            read.add(field);
            own.add(field);
          }
        },
      );
    // An interface can say a number at some amounts only, such as that of the day before while it is another one than
    // that of today. The data goes on, so a page says it in one run and not in the next.
    const comes = new Set<Field>();
    const wasOwn = (one: Field) =>
      wasShown.get(spot)?.find((it) => it.name === one.name && it.own.includes(spot));
    await inTurn(
      here.filter((one) => one.hows[0] === "more" && !own.has(one) && wasOwn(one)),
      workers,
      async (field) => {
        const before = wasOwn(field)?.beside?.[spot];
        const now = numbersOf(field);
        // The interface before has said it with the same numbers, so this one has lost it.
        if (before?.includes(now.sum)) return;
        const isNought = now.own.every((one) => one === 0);
        // Nobody knows whether the one before has said it of nought.
        if (isNought && !before) return;
        const next = `qz${(Number.parseInt(field.mark.slice(2), 36) + 1).toString(36)}`;
        // There is nothing less than nought.
        const other = isNought
          ? ({ field: { ...field, mark: next }, how: "more" } as const)
          : ({ field, how: "less" } as const);
        const pair = async () => {
          const [one, two] = await Promise.all([again([{ field, how: "more" }]), again([other])]);
          return isBroken(one, base) || isBroken(two, base)
            ? []
            : differing(one.read, two.read, "words", [restless.words, chance.words]);
        };
        // Twice the same is no chance.
        const [first, second] = [await pair(), await pair()];
        const isNumber = (sign: string) =>
          first.some((it) => it.startsWith(sign) && /\d/.test(it) && second.includes(it));
        if (isNumber("-") && isNumber("+")) comes.add(field);
      },
    );
    // Another interface can have it in a menu, or in a list of options, where this one has it on the page.
    const lost = (wasShown.get(spot) ?? []).filter(
      (one) => !isAround(one, wishes.shown?.measured ?? []),
    );
    const isLost = (field: Field) => {
      const was = lost.find((one) => one.name === field.name);
      if (!was || unsure.has(field) || comes.has(field)) return false;
      return !(was.own.includes(spot) ? own : isShown).has(field);
    };
    const isShown = new Set([...read, ...looks]);
    const left = here.filter(isLost);
    if (left.length > 0) {
      const menusWith = async (some: Field[], turn = 0) => {
        let menus = new Map<string, string[]>();
        const changes = some.map((field) => ({ field, how: howOf(field, turn) }));
        const look = await again(changes, 1, undefined, async (page) => {
          menus = await openedIn(page);
        });
        return { menus, look };
      };
      const [first, second] = [await menusWith([]), await menusWith([])];
      const moving = new Set(openedOther(first.menus, second.menus).map((one) => one.slice(1)));
      const hunt = async (some: Field[], turn: number): Promise<void> => {
        const [only] = some;
        if (!only) return;
        const { menus, look } = await menusWith(some, turn);
        const pieces = openedOther(first.menus, menus).filter((one) => !moving.has(one.slice(1)));
        // On a page that says much less, there can be a menu less as well.
        if (pieces.length === 0 && !isOther(look)) return;
        if (some.length > 1) return inHalves(some, (half) => hunt(half, turn));
        if (pieces.length === 0) return;
        read.add(only);
        of(only.name).pressed.add(spot);
        if (isSaid(only, howOf(only, turn), look, { pieces, around: [], isMaybe: false }))
          own.add(only);
      };
      if (first.menus.size > 0)
        for (const turn of [0, 1])
          await hunt(
            left.filter((one) => one.hows[turn] && isLost(one) && !of(one.name).pressed.has(spot)),
            turn,
          );
    }
    for (const one of read) of(one.name).words.add(spot);
    for (const one of own) of(one.name).own.add(spot);
    for (const one of looks) of(one.name).looks.add(spot);
    for (const one of unsure) of(one.name).unsure.add(spot);
    for (const one of comes) of(one.name).comes.add(spot);
    return triedOf([...read, ...looks]);
  };

  // Pages with the same shape after each other, because what one has shown need not be looked for again on the next.
  const inShapes = (all: Place[]) =>
    [...new Set(all.map((one) => one.shape))].map((shape) =>
      devices.flatMap((device) =>
        all.filter((one) => one.shape === shape).map((place) => ({ place, device })),
      ),
    );
  const shapes = inShapes(pages);
  // More shapes than places to load in, so that nobody waits for the last look at one page.
  let [done, waiting] = [0, pages.length * devices.length];
  const tell = wishes.telling?.("Pages at a width of which the data is known");
  tell?.(done, waiting);
  const inShape = async (some: { place: Place; device: Device }[]) => {
    /** What is shown at another width and was not found here. */
    const missedAt = (place: Place, device: Device) => {
      const spot = placeOf(place, device);
      const others = devices.map((it) => placeOf(place, it)).filter((it) => it !== spot);
      return [...(givenAt.get(spot) ?? [])].filter((name) => {
        const { words, looks, unsure } = of(name);
        return (
          ![words, looks, unsure].some((all) => all.has(spot)) &&
          others.some((it) => words.has(it) || looks.has(it))
        );
      });
    };
    // A width that comes later was asked for everything that an earlier one has shown. When it is known what each
    // page has to show, it was asked for that, and what is missing is looked for on all pages below.
    const again = wishes.shown ? [] : some.filter(({ device }) => device !== devices.at(-1));
    for (const [at, { place, device }] of [...some, ...again].entries())
      try {
        const missed =
          at >= some.length
            ? missedAt(place, device)
            : wishes.shown && missingAt(placeOf(place, device));
        if (at >= some.length && missed?.length === 0) continue;
        // A machine with much to do can let one look take too long.
        await measure(place, device, missed).catch(() => measure(place, device, missed));
        if (at < some.length) tell?.(++done, --waiting);
      } catch (error) {
        if (at >= some.length) {
          for (const one of missedAt(place, device)) of(one).unsure.add(placeOf(place, device));
          continue;
        }
        failed.add(placeOf(place, device));
        facts.notLooked.push({
          what: `the data on ${place.address} at ${device.width}`,
          why: (error as Error).message.split("\n")[0] ?? "",
          on: place.address,
        });
      }
    if (!wishes.shown) await confirm(some);
  };
  /**
   * Among many fields that are changed at once, something that the page does by itself can fall together with one of
   * them. What only one width has shown is tried by itself, but for a text that was found by its mark. What was
   * chance would be missed in every comparison.
   */
  const confirm = async (some: { place: Place; device: Device }[]) => {
    if (devices.length < 2) return;
    const doubted = new Map<string, Set<string>>();
    for (const { place, device } of some) {
      const spot = placeOf(place, device);
      const others = devices.map((it) => placeOf(place, it)).filter((it) => it !== spot);
      for (const name of givenAt.get(spot) ?? []) {
        const { words, own, looks } = of(name);
        const isMarked = own.has(spot) && fields.get(name).hows[0] === "words";
        const isElse = others.some((it) => words.has(it) || looks.has(it));
        /** The other width has not shown the value itself. */
        const isMore = own.has(spot) && !others.some((it) => own.has(it));
        if (!isMarked && (words.has(spot) || looks.has(spot)) && (!isElse || isMore))
          doubted.set(spot, (doubted.get(spot) ?? new Set()).add(name));
      }
    }
    /** What each of these pages has shown now. Nothing when it could not be opened. */
    const tried = new Map<string, (Tried | undefined)[]>();
    for (const { place, device } of some) {
      const spot = placeOf(place, device);
      const names = [...(doubted.get(spot) ?? [])];
      if (names.length === 0 || leadsTo.has(spot)) continue;
      const one = await measure(place, device, names, true).catch(() => undefined);
      tried.set(spot, [...(tried.get(spot) ?? []), one]);
    }
    for (const [spot, all] of tried) {
      if (all.includes(undefined)) continue;
      for (const name of doubted.get(spot) ?? []) {
        const { words, own, looks } = of(name);
        if (!all.some((one) => one?.own.has(name))) own.delete(spot);
        if (all.some((one) => one?.shown.has(name))) continue;
        words.delete(spot);
        looks.delete(spot);
      }
    }
  };
  // What the first page shows of the person who is signed in need not be found on each of the others.
  const [start, ...others] = shapes;
  // The one that takes longest does not begin last, because its pages wait for each other.
  others.sort((one, other) => other.length - one.length);
  if (start) await inShape(start);
  await inTurn(others, 2 * workers, inShape);
  if (wishes.shown) {
    takeOver();
    const wantedNow = [...missing()];
    const all = [...shapes, ...inShapes(stays)];
    const tell = wishes.telling?.("Pages at a width that were asked for what is missing on others");
    let [done, waiting] = [0, all.flat().length];
    await inTurn(all, 2 * workers, async (some) => {
      for (const { place, device } of some) {
        tell?.(done++, waiting--);
        const spot = placeOf(place, device);
        const given = givenAt.get(spot);
        const wanted = wantedNow.filter(
          (name) =>
            given?.has(name) &&
            !(isStaying.has(place.shape) && isAsked.has(name)) &&
            !wasShown.get(spot)?.some((one) => one.name === name) &&
            !of(name).own.has(spot),
        );
        if (wanted.length === 0 || leadsTo.has(spot)) continue;
        // Where it cannot be told, the page is not named as the new place.
        await measure(place, device, wanted).catch(() => undefined);
      }
    });
  }

  takeOver();
  facts.measured = [...new Set(facts.measured)].filter((one) => !failed.has(one)).sort();

  const names = [...new Set([...fields.seen, ...[...givenAt.values()].flatMap((one) => [...one])])]
    .filter(Boolean)
    .sort();
  facts.facts = names.map((name) => {
    const { words, own, looks, pressed, unsure, comes } = of(name);
    const [how] = fields.get(name).hows;
    const beside = Object.entries(besides.get(name) ?? {}).filter(([spot]) => own.has(spot));
    return {
      name,
      kind: how === "words" ? "text" : how === "more" ? "number" : "other",
      words: [...words].sort(),
      own: [...own].sort(),
      looks: [...looks].filter((at) => !words.has(at)).sort(),
      ...(pressed.size > 0 && { pressed: [...pressed].sort() }),
      ...(comes.size > 0 && { comes: [...comes].sort() }),
      ...(beside.length > 0 && { beside: Object.fromEntries(beside.sort()) }),
      unsure: [...unsure].filter((at) => !words.has(at)).sort(),
    };
  });
  const places = new Map(names.map((name, at) => [name, at]));
  facts.given = Object.fromEntries(
    [...givenAt]
      .sort(([one], [other]) => one.localeCompare(other))
      .map(([spot, all]) => [
        spot,
        [...all].map((one) => places.get(one) ?? 0).sort((a, b) => a - b),
      ]),
  );
  if (names.length === 0)
    facts.notLooked.push({
      what: "which data each page shows",
      why: "the application gives its data neither as an answer in JSON nor as a list in a module that its server for development hands out",
    });

  // Where the data is not known there are only the words of the page. Those that change by themselves say nothing.
  const blind = spotsByWords(facts);
  // In the interface before other pages were read by their words, and only of these somebody asks.
  const wasBlind = wishes.shown && spotsByWords(wishes.shown);
  await inTurn(
    shapes
      .flat()
      .map((one) => ({ ...one, spot: placeOf(one.place, one.device) }))
      .filter(({ spot }) => blind.has(spot) && (!wasBlind || wasBlind.has(spot))),
    workers,
    async ({ place, device, spot }) => {
      const looks: Census["values"][] = [];
      const after = async (page: Page) => looks.push((await page.evaluate(takeCensus, [])).values);
      await look(place, device, { after }).catch(() => undefined);
      await look(place, device, { after }).catch(() => undefined);
      const [one, other] = looks;
      if (!one || !other) return;
      const all = one.filter(
        ({ label, values }) =>
          other.find((it) => it.label === label)?.values.join("\n") !== values.join("\n"),
      );
      if (all.length > 0 && facts.restless)
        facts.restless[spot] = [
          ...new Set([...(facts.restless[spot] ?? []), ...all.map((it) => it.label)]),
        ].sort();
    },
  );
  return {
    facts,
    learned: fields.learned,
    asked: { lists: [...lists.values()].sort(), modules: [...files].sort() },
  };
}

const placeOf = (place: Place, device: Device) => `${place.shape} ${device.width}`;
/** The kind of page of such a place. */
const shapeIn = (spot: string) => spot.slice(0, spot.lastIndexOf(" "));

/** A fact that stands on most pages belongs to what is around them, such as the name of who has signed in. */
export const isAround = ({ words }: Fact, measured: string[]) =>
  measured.length >= 6 && words.length * 2 > measured.length;

/**
 * Pages of which the data says nothing, because none of it can be read there but what stands on most pages, such as
 * the name of whoever is signed in. A server that writes its pages itself makes such pages.
 */
export function spotsByWords({ facts, measured }: Facts): Set<string> {
  const known = new Set(
    facts.filter((one) => !isAround(one, measured)).flatMap((one) => one.words),
  );
  return new Set(measured.filter((one) => !known.has(one)));
}

async function inHalves<One>(all: One[], work: (some: One[]) => Promise<unknown>) {
  const middle = Math.ceil(all.length / 2);
  await Promise.all([work(all.slice(0, middle)), work(all.slice(middle))]);
}

/** Does something to each, some at a time. */
export async function inTurn<One>(all: One[], many: number, work: (one: One) => Promise<unknown>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(many, all.length) }, async () => {
      for (let at = next++; at < all.length; at = next++) await work(all[at] as One);
    }),
  );
}
