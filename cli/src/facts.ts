import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Browser, Page, Route } from "playwright";
import { type Read, readPage } from "./census.ts";
import type { Explored } from "./explore.ts";
import { type Device, settled, watched } from "./visit.ts";

/**
 * Finds which data can be read on which page. Every field of the data is changed once, in memory and only for one
 * look at the page, and the page either says something else then or it does not. So nothing has to be known of how
 * the interface writes a sum or a day, and an interface that is written anew is measured in the same way.
 */

type Value = string | number | boolean | null | undefined | Value[] | { [name: string]: Value };
type Row = { [name: string]: Value };

/** Where records come from: a module of the source that a server for development hands out, or an answer of a server. */
export interface Source {
  kind: "module" | "answer";
  /** The path of the address, without its query. */
  at: string;
  /** The way to the records in it, such as `loans` or `data.items`. */
  way: string;
  /** What a person would call them. */
  name: string;
}

export interface DataField {
  source: Source;
  /** Such as `title`, `climate.lowest` or `reports[].remark`. */
  field: string;
  how: Bend["how"];
}

export interface Bend {
  way: string;
  field: string;
  how: "words" | "next" | "number" | "day" | "flip";
  /** What is put behind the words, so that they are found in a page. */
  mark: string;
}

/**
 * Changes one field in every record. It runs here and inside a page, where it is sent as text, so it knows
 * nothing of this file. `next` gives each value the one that follows among those of the field.
 */
export function bend(holder: unknown, { way, field, how, mark }: Bend): number {
  let rows: unknown = holder;
  for (const part of way.split(".").filter(Boolean)) rows = (rows as Row | undefined)?.[part];
  if (!Array.isArray(rows)) return 0;
  const parts = field.split(".");
  const last = parts.pop() ?? "";
  let holders: Row[] = rows as Row[];
  for (const part of parts) {
    const name = part.replace("[]", "");
    holders = holders.flatMap((one) => {
      const next = one?.[name];
      return (Array.isArray(next) ? next : [next]).filter(
        (it): it is Row => typeof it === "object" && it !== null,
      );
    });
  }
  const values = holders.map((one) => one[last]);
  const keyOf = (value: Value) => JSON.stringify(value);
  const known = [...new Set(values.filter((one) => one != null).map(keyOf))].sort();
  const later = (value: string) =>
    value.replace(/^(\d{4})-(\d\d)-(\d\d)/, (day) =>
      new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10),
    );
  let changed = 0;
  for (const one of holders) {
    const value = one[last];
    if (value == null) continue;
    let next: Value = value;
    if (how === "words" && typeof value === "string")
      next = value.includes("@") ? `${mark}${value}` : `${value} ${mark}`;
    if (how === "day" && typeof value === "string") next = later(value);
    if (how === "number" && typeof value === "number") {
      const more = value * 1.37 + 1;
      next = Number.isInteger(value) ? Math.round(more) : more;
    }
    if (how === "flip") next = !value;
    if (how === "next") {
      const at = known.indexOf(keyOf(value));
      next = JSON.parse(known[(at + 1) % known.length] ?? "null") as Value;
    }
    if (next === value) continue;
    try {
      one[last] = next;
      changed++;
    } catch {
      return 0;
    }
  }
  return changed;
}

/** The fields of some records, with the way in which each can be changed. */
export function fieldsOf(rows: Row[], ids: Set<string>): { field: string; how: Bend["how"] }[] {
  const found = new Map<string, Value[]>();
  const walk = (one: Row, before: string, depth: number) => {
    for (const [name, value] of Object.entries(one)) {
      const path = before + name;
      if (Array.isArray(value) && value.some((it) => typeof it === "object" && it !== null)) {
        if (depth < 2)
          for (const it of value)
            if (typeof it === "object" && it !== null) walk(it as Row, `${path}[].`, depth + 1);
      } else if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        if (depth < 2) walk(value, `${path}.`, depth + 1);
      } else found.set(path, [...(found.get(path) ?? []), value]);
    }
  };
  for (const one of rows) walk(one, "", 0);
  return [...found].flatMap(([field, all]): { field: string; how: Bend["how"] }[] => {
    const values = all.filter((one) => one != null);
    const [first] = values;
    if (first === undefined) return [];
    const distinct = new Set(values.map((one) => JSON.stringify(one))).size;
    // The name by which the application itself finds a record. Another one would lead nowhere.
    if (/(^|\.)(id|key|slug|uuid|_id)$/i.test(field)) return [];
    if (typeof first === "boolean") return [{ field, how: "flip" }];
    if (typeof first === "number") return [{ field, how: "number" }];
    if (Array.isArray(first)) return distinct > 1 ? [{ field, how: "next" }] : [];
    if (typeof first !== "string") return [];
    const words = values as string[];
    if (words.every((one) => /^\d{4}-\d\d-\d\d/.test(one))) return [{ field, how: "day" }];
    // Something that names another record, and a word out of a few that the application knows.
    const isName = words.every((one) => ids.has(one));
    const isWord = words.every((one) => /^[a-z][\w-]*$/i.test(one)) && distinct <= 12;
    if (isName || isWord) return distinct > 1 ? [{ field, how: "next" }] : [];
    return [{ field, how: "words" }];
  });
}

const isRow = (one: unknown): one is Row =>
  typeof one === "object" && one !== null && !Array.isArray(one) && Object.keys(one).length > 1;

/** Every list of records in a value, by the way to it. */
export function listsIn(value: unknown, way = "", depth = 0): { way: string; rows: Row[] }[] {
  if (Array.isArray(value)) {
    const rows = value.filter(isRow);
    return rows.length > 1 && rows.length === value.length ? [{ way, rows }] : [];
  }
  if (typeof value !== "object" || value === null || depth > 3) return [];
  return Object.entries(value).flatMap(([name, one]) =>
    listsIn(one, way ? `${way}.${name}` : name, depth + 1),
  );
}

/** The modules of the source that a page has loaded, with the lists of records in them. */
async function modulesOf(page: Page, root: string, style: string[]) {
  const urls = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((one) => one.name)
      .filter((one) => new URL(one).origin === location.origin),
  );
  const own = urls.filter((one) => {
    const path = decodeURIComponent(new URL(one).pathname).slice(1);
    return (
      /\.(m?[jt]sx?|json)$/.test(path) &&
      !/(^|\/)node_modules\//.test(path) &&
      !style.some((it) => path.startsWith(`${it}/`)) &&
      existsSync(join(root, path))
    );
  });
  // A module that is loaded already gives the same objects again and does nothing a second time.
  return page.evaluate(async (all) => {
    const plain = (value: unknown): boolean =>
      value === null ||
      ["string", "number", "boolean", "undefined"].includes(typeof value) ||
      (Array.isArray(value)
        ? value.every(plain)
        : typeof value === "object" &&
          Object.getPrototypeOf(value) === Object.prototype &&
          !("$$typeof" in value) &&
          Object.values(value).every(plain));
    const found: { url: string; lists: Record<string, unknown> }[] = [];
    for (const url of all) {
      const given = (await import(/* @vite-ignore */ url).catch(() => ({}))) as object;
      const lists = Object.fromEntries(
        Object.entries(given).filter(
          ([, value]) =>
            Array.isArray(value) && value.length > 1 && value.length < 5000 && plain(value),
        ),
      );
      if (Object.keys(lists).length > 0) found.push({ url, lists });
    }
    return found;
  }, own);
}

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
  words: string[];
  looks: string[];
}

export interface Facts {
  /** Every field that was changed, also when no page shows it. */
  facts: Fact[];
  /** Pages at a width that were measured. */
  measured: string[];
  /** Why nothing or not everything could be measured. */
  notLooked: { what: string; why: string }[];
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
  tell?: (done: number, waiting: number) => void;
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

/** How many fields are changed together before each is looked at alone. */
const few = 5;
const placeOf = (place: Place, device: Device) => `${place.shape} ${device.width}`;
/** The pieces that one page has and the other has not, counted. */
function isOther(one: string[], other: string[], unsteady: Set<string>): boolean {
  const left = new Map<string, number>();
  for (const it of one) if (!unsteady.has(it)) left.set(it, (left.get(it) ?? 0) + 1);
  for (const it of other) if (!unsteady.has(it)) left.set(it, (left.get(it) ?? 0) - 1);
  return [...left.values()].some((many) => many !== 0);
}
const differing = (one: string[], other: string[]) => {
  const [a, b] = [new Set(one), new Set(other)];
  return [...a].filter((it) => !b.has(it)).concat([...b].filter((it) => !a.has(it)));
};

/** Lets every page load with the data changed. Nothing is written anywhere: the answers are changed on their way. */
async function bending(page: Page, bends: { source: Source; bend: Bend }[]) {
  const bySource = new Map<string, { source: Source; bends: Bend[] }>();
  for (const { source, bend: one } of bends) {
    const known = bySource.get(source.at) ?? { source, bends: [] };
    known.bends.push(one);
    bySource.set(source.at, known);
  }
  for (const [at, { source, bends: own }] of bySource)
    await page.route(
      (url) => decodeURIComponent(url.pathname) === at,
      async (route: Route) => {
        // Only what is read is changed on its way. What is sent to the same address is not for this to let through.
        if (route.request().method() !== "GET") return route.fallback();
        const answer = await route.fetch().catch(() => undefined);
        if (!answer?.ok()) return route.continue().catch(() => undefined);
        if (source.kind === "answer") {
          const body = (await answer.json().catch(() => undefined)) as unknown;
          if (body === undefined) return route.fulfill({ response: answer });
          for (const one of own)
            bend({ body }, { ...one, way: `body.${one.way}`.replace(/\.$/, "") });
          return route.fulfill({ response: answer, json: body });
        }
        const text = await answer.text();
        // The module changes what it gives away, before anything else has taken it.
        const changing = `\nimport * as liveryOwn from ${JSON.stringify(route.request().url())};\nfor (const one of ${JSON.stringify(own)}) (${bend.toString()})(liveryOwn, one);\n`;
        return route.fulfill({ response: answer, body: text + changing });
      },
    );
}

export async function factsOf(wishes: FactWishes): Promise<Facts> {
  const { browser, root, style, pages, devices, url, workers } = wishes;
  const facts: Facts = { facts: [], measured: [], notLooked: [] };
  const [first] = devices;
  if (!first || pages.length === 0) return facts;

  // What there is: the lists in the modules of the source, and those in the answers of a server.
  const found = new Map<string, { source: Source; rows: Row[] }>();
  const scout = async (place: Place) => {
    const context = await contextOf(first);
    const page = await context.newPage();
    await watched(page);
    const answers: Promise<void>[] = [];
    page.on("response", (answer) => {
      if (
        !/json/.test(answer.headers()["content-type"] ?? "") ||
        answer.request().method() !== "GET"
      )
        return;
      const at = decodeURIComponent(new URL(answer.url()).pathname);
      answers.push(
        answer
          .json()
          .then((body: unknown) => {
            for (const { way, rows } of listsIn(body)) {
              const name = way.split(".").at(-1) || at.split("/").filter(Boolean).at(-1) || at;
              found.set(`${at} ${way}`, { source: { kind: "answer", at, way, name }, rows });
            }
          })
          .catch(() => undefined),
      );
    });
    try {
      await page.goto(url + place.address, { waitUntil: "load", timeout: 30_000 });
      await settled(page);
      await Promise.all(answers);
      for (const { url: from, lists } of await modulesOf(page, root, style)) {
        const at = decodeURIComponent(new URL(from).pathname);
        for (const [name, rows] of Object.entries(lists))
          if ((rows as unknown[]).every(isRow))
            found.set(`${at} ${name}`, {
              source: { kind: "module", at, way: name, name },
              rows: rows as Row[],
            });
      }
    } finally {
      await context.close();
    }
  };
  const storage = await wishes
    .enter(pages[0]?.address ?? "/", first)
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
  await inTurn(pages, workers, (place) => scout(place).catch(() => undefined));

  const ids = new Set(
    [...found.values()].flatMap(({ rows }) =>
      rows.flatMap((row) => {
        const id = row.id ?? row.key ?? row.slug ?? row._id;
        return typeof id === "string" ? [id] : [];
      }),
    ),
  );
  const fields: (DataField & { bend: Bend; name: string })[] = [...found.values()].flatMap(
    ({ source, rows }) =>
      fieldsOf(rows, ids).map(({ field, how }) => ({
        source,
        field,
        how,
        name: `${source.name}: ${field.replaceAll("[]", "")}`,
        bend: { way: source.way, field, how, mark: "" },
      })),
  );
  if (fields.length === 0) {
    facts.notLooked.push({
      what: "which data each page shows",
      why: "the application gives its data neither as an answer in JSON nor as a list in a module that its server for development hands out",
    });
    return facts;
  }
  fields.forEach((one, at) => {
    one.bend.mark = `qz${(at + 36).toString(36)}`;
  });
  const byName = new Map<string, Fact>(
    fields.map(({ name }) => [name, { name, words: [], looks: [] }]),
  );

  // Pages with the same shape after each other, because what one has shown need not be looked for again on the next.
  const shapes = [...new Set(pages.map((one) => one.shape))].map((shape) =>
    devices.flatMap((device) =>
      pages.filter((one) => one.shape === shape).map((place) => ({ place, device })),
    ),
  );
  const jobs = shapes.flat();
  let [done, waiting] = [0, jobs.length * 4];
  const free = atMost(workers);
  const load = async (page: Page, place: Place): Promise<Read> => {
    await watched(page);
    await page.goto(url + place.address, { waitUntil: "load", timeout: 30_000 });
    await settled(page);
    done++;
    wishes.tell?.(done, waiting - done);
    return page.evaluate(readPage);
  };
  const measure = async ({ place, device }: (typeof jobs)[number]) => {
    const at = placeOf(place, device);
    const read = (bends: typeof fields): Promise<Read> =>
      free(async () => {
        const context = await contextOf(device);
        try {
          const page = await context.newPage();
          await bending(page, bends);
          return await load(page, place);
        } finally {
          await context.close();
        }
      });
    const note = (name: string, how: "words" | "looks") => {
      const fact = byName.get(name);
      if (fact && !fact[how].includes(at)) fact[how].push(at);
    };
    try {
      const [once, twice] = [await read([]), await read([])];
      const words = new Set(differing(once.words, twice.words));
      const looks = new Set(differing(once.looks, twice.looks));
      // All free texts at once: each has a mark of its own.
      const texts = fields.filter((one) => one.how === "words");
      const marked = (await read(texts)).words.join("\n");
      for (const one of texts) if (marked.includes(one.bend.mark)) note(one.name, "words");
      const isKnown = ({ name }: { name: string }, how: "words" | "looks", where = at) =>
        byName.get(name)?.[how].includes(where) === true;
      // Another object with a page of the same shape has said it already.
      const others = fields.filter((one) => one.how !== "words" && !isKnown(one, "words"));
      // What the page shows at another width it mostly shows at this one too, so these are looked at one by one.
      const expected = others.filter((one) =>
        devices.some((other) =>
          (["words", "looks"] as const).some((how) => isKnown(one, how, placeOf(place, other))),
        ),
      );
      const rest = others.filter((one) => !expected.includes(one));
      const changesOf = async (some: typeof fields) => {
        const other = await read(some);
        return {
          words: isOther(once.words, other.words, words),
          looks: isOther(once.looks, other.looks, looks),
        };
      };
      // One look with all of them changed says whether it is worth to go through them.
      const alone = async (one: (typeof fields)[number]) => {
        const change = await changesOf([one]);
        if (change.words) note(one.name, "words");
        else if (change.looks) note(one.name, "looks");
      };
      waiting += expected.length;
      const [any] = await Promise.all([
        rest.length > 0 ? changesOf(rest) : undefined,
        inTurn(expected, workers, alone),
      ]);
      if (any?.words || any?.looks) {
        // Then a few at a time, because most pages show few of them.
        const some = Array.from({ length: Math.ceil(rest.length / few) }, (_, at) =>
          rest.slice(at * few, (at + 1) * few),
        );
        waiting += some.length;
        await inTurn(some, workers, async (part) => {
          const together = await changesOf(part);
          if (!together.words && !together.looks) return;
          const [only] = part;
          if (part.length === 1 && only) return note(only.name, together.words ? "words" : "looks");
          waiting += part.length;
          for (const one of part) await alone(one);
        });
      }
      if (!facts.measured.includes(at)) facts.measured.push(at);
    } catch (error) {
      facts.notLooked.push({
        what: `the data on ${place.address} at ${device.width}`,
        why: (error as Error).message.split("\n")[0] ?? "",
      });
    }
  };
  // More shapes than places to load in, so that nobody waits for the last read of one page.
  await inTurn(shapes, 2 * workers, async (some) => {
    for (const one of some) await measure(one);
  });
  facts.facts = [...byName.values()].map((one) => ({
    ...one,
    words: one.words.sort(),
    looks: one.looks.filter((at) => !one.words.includes(at)).sort(),
  }));
  facts.measured.sort();
  return facts;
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
