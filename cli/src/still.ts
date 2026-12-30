import type { Page, Request, Route } from "playwright";
import type { Read } from "./census.ts";
import { bend, type Change } from "./data.ts";
import { door } from "./inside.ts";

/**
 * Lets a page be loaded again and again with nothing different but what is changed on purpose. The server would give
 * other numbers a moment later, the clock goes on, and some pages make up something new each time.
 */

/**
 * Runs in a page before its own scripts. What it draws by chance follows from `seed`. A day and an hour that it asks
 * for are always `now`. Its clock goes on from there, because some pages wait until a while has passed on it.
 */
export function steady({ now, seed }: { now: number; seed: number }) {
  const { Date: Real, performance } = window;
  const start = performance.now();
  const at = () => Math.floor(now + performance.now() - start);
  const Own = new Proxy(Real, {
    apply: () => new Real(now).toString(),
    construct: (target, words: [], own) =>
      Reflect.construct(target, words.length > 0 ? words : [now], own) as object,
    get: (target, name) => (name === "now" ? at : (Reflect.get(target, name) as unknown)),
  });
  Real.prototype.constructor = Own;
  window.Date = Own;

  let state = seed;
  const draw = () => {
    state = (state + 0x6d2b79f5) | 0;
    let one = Math.imul(state ^ (state >>> 15), 1 | state);
    one = (one + Math.imul(one ^ (one >>> 7), 61 | one)) ^ one;
    return ((one ^ (one >>> 14)) >>> 0) / 4294967296;
  };
  Math.random = draw;
  if (!window.Crypto) return;
  const fill = <Kind extends ArrayBufferView | null>(into: Kind): Kind => {
    if (into) {
      const bytes = new Uint8Array(into.buffer, into.byteOffset, into.byteLength);
      for (let index = 0; index < bytes.length; index++) bytes[index] = Math.floor(draw() * 256);
    }
    return into;
  };
  Crypto.prototype.getRandomValues = fill as typeof Crypto.prototype.getRandomValues;
  if ("randomUUID" in Crypto.prototype)
    Crypto.prototype.randomUUID = () => {
      const all = [...fill(new Uint8Array(16))].map((one) => one.toString(16).padStart(2, "0"));
      const text = all.join("");
      return `${text.slice(0, 8)}-${text.slice(8, 12)}-4${text.slice(13, 16)}-a${text.slice(17, 20)}-${text.slice(20)}`;
    };
}

interface Answer {
  /** The address without its query. */
  path: string;
  /** The whole address, when it was only asked for and can be asked for again. */
  ask?: string;
  status: number;
  headers: Record<string, string>;
  body: Buffer;
  /** What the body says, when it is JSON. */
  value?: unknown;
}

/** A time or a number that is different at every request does not make it another request. */
export const alike = (key: string) => key.replace(/\d{4}-\d\d-\d\d(T|%20)[\w:.%+-]*|\d{8,}/g, "0");

/** What a page was answered once, for every time that it is loaded after that. */
export class Answers {
  private readonly all = new Map<string, Answer[]>();
  private readonly coming: Promise<void>[] = [];

  private static keyOf(request: Request) {
    return `${request.method()} ${request.url()} ${request.postData() ?? ""}`;
  }

  /** Keeps whatever comes from now on, but for scripts, pictures and fonts, which are the same each time. */
  listen(page: Page) {
    page.on("requestfinished", (request) => {
      if (!["document", "fetch", "xhr"].includes(request.resourceType())) return;
      this.coming.push(this.keep(request).catch(() => undefined));
    });
  }

  private async keep(request: Request) {
    const url = new URL(request.url());
    const answer = await request.response();
    if (!answer || url.pathname === door || (answer.status() >= 300 && answer.status() < 400))
      return;
    // The body is given as it is after it was unpacked, and who is signed in is known already.
    const {
      "content-encoding": _,
      "content-length": __,
      "transfer-encoding": ___,
      "set-cookie": ____,
      ...headers
    } = await answer.allHeaders();
    const body = await answer.body();
    const kept: Answer = {
      path: decodeURIComponent(url.pathname),
      ...(request.method() === "GET" && { ask: url.href }),
      status: answer.status(),
      headers,
      body,
    };
    if (/json/.test(headers["content-type"] ?? ""))
      try {
        kept.value = JSON.parse(body.toString("utf8"));
      } catch {
        // It says that it is JSON, and it is not.
      }
    const key = Answers.keyOf(request);
    this.all.set(key, [...(this.all.get(key) ?? []), kept]);
  }

  /** Waits for those that are still on their way. One that never ends is asked for anew each time. */
  async done() {
    let seen = -1;
    while (seen < this.coming.length) {
      seen = this.coming.length;
      await Promise.race([
        Promise.all(this.coming),
        new Promise((next) => setTimeout(next, 3000).unref()),
      ]);
    }
  }

  /** The answers with data, but not the page itself. */
  get data(): { path: string; ask?: string; value: unknown }[] {
    return [...this.all.values()]
      .flat()
      .flatMap(({ path, ask, value, status }) =>
        value === undefined || status >= 400 ? [] : [{ path, ...(ask && { ask }), value }],
      );
  }

  private find(request: Request): Answer[] | undefined {
    const key = Answers.keyOf(request);
    const exact = this.all.get(key);
    if (exact) return exact;
    const [like] = [...this.all].filter(([one]) => alike(one) === alike(key));
    return like?.[1];
  }

  /**
   * Gives every answer again, and changes what `changes` names by the path of the address. What was not asked for
   * the first time goes on its way.
   */
  async give(page: Page, changes: Map<string, Change[]>) {
    const times = new Map<Answer[], number>();
    await page.route("**/*", async (route: Route, request) => {
      const all = this.find(request);
      if (!all) return route.fallback();
      const time = times.get(all) ?? 0;
      times.set(all, time + 1);
      const { status, headers, body, value, path } = all[Math.min(time, all.length - 1)] as Answer;
      const own = value === undefined ? undefined : changes.get(path);
      let changed = 0;
      const holder = own && structuredClone(value);
      for (const one of own ?? []) changed += bend(holder, one);
      return route
        .fulfill({ status, headers, body: changed > 0 ? JSON.stringify(holder) : body })
        .catch(() => undefined);
    });
  }
}

export type Kind = "words" | "looks";
const at = { words: "wordsAt", looks: "looksAt" } as const;

/** Everything that stands at each place, one piece behind the other. */
function piecesAt(read: Read, kind: Kind): Map<string, string> {
  const all = new Map<string, string>();
  for (const [index, place] of read[at[kind]].entries())
    all.set(place, `${all.get(place) ?? ""}${read[kind][index]}\n`);
  return all;
}

/** With which whole words two texts begin alike. */
function alikeFrom(one: string, other: string): string {
  let to = 0;
  while (to < one.length && one[to] === other[to]) to++;
  // A number that has grown from 1003 to 1007 has nothing in common with itself.
  const isInside = (text: string) =>
    /[\p{L}\p{N}.,]/u.test(text[to - 1] ?? "") && /[\p{L}\p{N}.,]/u.test(text[to] ?? "");
  while (to > 0 && (isInside(one) || isInside(other))) to--;
  return one.slice(0, to);
}
const reversed = (text: string) => [...text].reverse().join("");

/** What is different on a page although nothing was changed. */
export class Restless {
  /** Places where the same thing says something else, with the words that stay before and behind it. */
  private readonly places = new Map<string, { first: string; last: string }>();
  /** Around things that come and go. Nobody can tell there what belongs to what. */
  private readonly around = new Set<string>();

  private readonly kind: Kind;

  constructor(kind: Kind) {
    this.kind = kind;
  }

  /** Notes what is different between two looks at the same page. */
  add(one: Read, other: Read) {
    const [a, b] = [piecesAt(one, this.kind), piecesAt(other, this.kind)];
    for (const place of new Set([...a.keys(), ...b.keys()])) {
      const [text, now] = [a.get(place), b.get(place)];
      if (text === now) continue;
      if (text === undefined || now === undefined) {
        this.around.add(place.slice(0, place.lastIndexOf("/")));
        continue;
      }
      const { first = text, last = text } = this.places.get(place) ?? {};
      this.places.set(place, {
        first: alikeFrom(first, now),
        last: reversed(alikeFrom(reversed(last), reversed(now))),
      });
    }
    return this;
  }

  /** Whether a part of the page is so restless that something can stand there without anybody knowing. */
  get isOpen() {
    return this.around.size > 0;
  }

  has(place: string): boolean {
    if (this.places.has(place)) return true;
    for (const one of this.around) if (place === one || place.startsWith(`${one}/`)) return true;
    return false;
  }

  /** What stands at one of these places. */
  textAt(read: Read, place: string): string {
    return this.places.has(place) ? (piecesAt(read, this.kind).get(place) ?? "") : "";
  }

  /** The restless places at which also the words have changed that always stay. */
  brokenIn(read: Read): string[] {
    if (this.places.size === 0) return [];
    const now = piecesAt(read, this.kind);
    return [...this.places].flatMap(([place, { first, last }]) => {
      const text = now.get(place);
      return text === undefined || (text.startsWith(first) && text.endsWith(last)) ? [] : [place];
    });
  }
}

/**
 * Each number with the word beside it, where nothing else stands in the part of the page that holds the two. In a row
 * a number has more than one neighbour, and rows can change places.
 */
function numbersWithWords({ words, wordsAt }: Read): { piece: string; places: string[] }[] {
  const isIn = (part: string, index: number) => `${wordsAt[index] ?? "none"}/`.startsWith(part);
  return words.slice(1).flatMap((second, index) => {
    const [first, from, to] = [words[index] ?? "", wordsAt[index] ?? "", wordsAt[index + 1] ?? ""];
    if (/^\d+$/.test(first) === /^\d+$/.test(second)) return [];
    const [one, other] = [from.split("/"), to.split("/")];
    const at = one.findIndex((it, depth) => it !== other[depth]);
    const part = `${one.slice(0, at < 0 ? one.length : at).join("/")}/`;
    if (isIn(part, index - 1) || isIn(part, index + 2)) return [];
    return [{ piece: `${first} ${second}`, places: [from, to] }];
  });
}

/**
 * The pieces that one page has and the other has not, counted, with the way it goes: "-" for one that is gone and
 * "+" for a new one. Those at restless places are left out. When all the words are the same, a number can still
 * stand beside another one: "Failed 0, Running 9" and "Failed 9, Running 0".
 */
export function differing(one: Read, other: Read, kind: Kind, restless: Restless[] = []): string[] {
  const without = (of: (read: Read) => { piece: string; places: string[] }[]) => {
    const left = new Map<string, number>();
    for (const [read, by] of [
      [one, 1],
      [other, -1],
    ] as const)
      for (const { piece, places } of of(read))
        if (!restless.some((it) => places.some((place) => it.has(place))))
          left.set(piece, (left.get(piece) ?? 0) + by);
    return [...left].flatMap(([piece, many]) =>
      many === 0 ? [] : [`${many > 0 ? "-" : "+"}${piece}`],
    );
  };
  const pieces = without((read) =>
    read[kind].map((piece, index) => ({ piece, places: [read[at[kind]][index] ?? ""] })),
  );
  return pieces.length > 0 || kind === "looks" ? pieces : without(numbersWithWords);
}
