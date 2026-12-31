import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext, Request } from "playwright";
import { sha256 } from "./archive.ts";
import {
  askOf,
  Behind,
  type DataKept,
  firstsPath,
  type List,
  listsIn,
  type Moving,
} from "./behind.ts";
import { write } from "./project.ts";

/**
 * Some lists get other records whenever somebody opens the application: who has signed in, and which pages they opened.
 * A command signs in and opens hundreds of pages, so it moves such lists itself, and what was in them first is not on
 * their first page any more. A record keeps what the server answered first, and gives it to every page that asks for
 * the same after that. When all pages were looked at it asks the server again, and so finds the lists that have moved
 * meanwhile. A comparison gives the pages the first answers for these lists alone.
 *
 * So both interfaces are measured with the same records. Nothing is excused by it: a column that shows nothing of a
 * record that the page was given is gone, whatever has come into the list since.
 */

/** What the server has answered first. */
export interface FirstAnswer {
  /** What was asked for, from the start of the application. */
  ask: string;
  /** A checksum of what the application has said with it, such as which customer it is for. */
  by: string;
  /** When it was asked. An application can ask for the last seven days. */
  on: number;
  headers: Record<string, string>;
  text: string;
}

/** Answers that a window is given in place of those of the server. */
export interface Given {
  find: (request: Request) => FirstAnswer | undefined;
  /** Keeps what comes into this window from the server. */
  listen: (context: BrowserContext) => void;
}

/** An answer that is larger than this is not kept. */
const large = 5_000_000;
/**
 * What works for a while only, or what nobody may keep: an address with a signature in it, and a field with a token or
 * a password. The token for the next part of a list is neither.
 */
const isPassing = [
  /[?&][^=&"\s]*(token|secret|password|signature|\bsig|api_?key)[^=&"\s]*=/i,
  /"(?![^"]*(page|next|cursor|continu))[^"]*(token|secret|password|csrf|xsrf|jwt)"\s*:\s*"[^"]/i,
];
/** What a list says beside its records, such as how many there are. */
const isOfList =
  /^(content-type|content-range|link|access-control-expose-headers|x-.*(total|count|page|next|prev|more|limit|offset).*)$/i;
/** What an application says with a request that is another thing each time, or for each person. */
const isOfOnce =
  /request|correlation|trace|span|csrf|xsrf|nonce|time|date|signature|token|auth|session|key|version/i;

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const pathOf = (ask: string) => ask.split("?")[0] ?? "";

/** What tells one record from another, when no two in a list have the same. */
const keys = ["id", "_id", "uuid", "key", "slug", "name", "title", "label"];

/** The records of all lists in an answer, in their order, by where the lists stand. Lists inside of records count too. */
function recordsIn(answer: unknown): Map<string, string[]> {
  const found = new Map<string, string[]>();
  const walk = (value: unknown, way: string) => {
    if (Array.isArray(value)) {
      if (!value.every(isPlain)) return;
      const key = keys.find((name) => {
        const all = value.map((one) => one[name]);
        const isKey = (one: unknown) => typeof one === "string" || typeof one === "number";
        return all.every(isKey) && new Set(all).size === all.length;
      });
      // A record without a key is another one as soon as anything in it is.
      const records = value.map((one) => (key ? String(one[key]) : JSON.stringify(one)));
      found.set(way, [...(found.get(way) ?? []), ...records]);
      for (const one of value) walk(one, way);
    } else if (isPlain(value))
      for (const [name, it] of Object.entries(value)) walk(it, `${way}.${name}`);
  };
  walk(answer, "");
  return found;
}

/** Whether two answers have other records. Another number beside the same records does not count. */
export function isOtherList(one: unknown, other: unknown): boolean {
  const [before, now] = [recordsIn(one), recordsIn(other)];
  return [...new Set([...before.keys(), ...now.keys()])].some(
    (way) => JSON.stringify(before.get(way) ?? []) !== JSON.stringify(now.get(way) ?? []),
  );
}

const day = 24 * 60 * 60_000;
/** An address with its times apart, because "the last seven days" is another address at every moment. */
function timesApart(ask: string, on: number): { rest: string; times: number[] } {
  const times: number[] = [];
  let plain = ask;
  try {
    plain = decodeURIComponent(ask);
  } catch {
    // Then it is taken as it is.
  }
  const rest = plain.replace(
    /\d{4}-\d\d-\d\d(T[\d:.]+(Z|[+-]\d\d:?\d\d)?)?|\b\d{10}(\d{3})?\b/g,
    (words) => {
      const time = /^\d+$/.test(words)
        ? Number(words) * (words.length > 10 ? 1 : 1000)
        : Date.parse(words);
      // A number that is no time of these years is the key of something.
      if (Number.isNaN(time) || Math.abs(on - time) > 1000 * day) return words;
      times.push(time);
      return "<time>";
    },
  );
  return { rest, times };
}

/** Whether two requests mean the same, each at its own time: the same address, or one that is as long ago. */
export function isSameAsk(
  one: Pick<FirstAnswer, "ask" | "on">,
  other: Pick<FirstAnswer, "ask" | "on">,
): boolean {
  if (one.ask === other.ask) return true;
  const [a, b] = [timesApart(one.ask, one.on), timesApart(other.ask, other.on)];
  return (
    a.times.length > 0 &&
    a.rest === b.rest &&
    a.times.every((time, at) => {
      const then = b.times[at] ?? 0;
      const [ago, thenAgo] = [one.on - time, other.on - then];
      // What begins with a day is the same as long as it is as many days ago.
      const isSameDay =
        (time - then) % day === 0 && Math.floor(ago / day) === Math.floor(thenAgo / day);
      return isSameDay || Math.abs(ago - thenAgo) < 10 * 60_000;
    })
  );
}

/** What an application says with its requests that can make the answer another one. */
const byOf = (request: Request) => {
  const own = Object.entries(request.headers())
    .filter(([name]) => name.startsWith("x-") && !isOfOnce.test(name))
    .sort(([one], [other]) => one.localeCompare(other));
  return own.length > 0 ? sha256(Buffer.from(JSON.stringify(own))).slice(0, 8) : "";
};
const isData = (request: Request) =>
  request.method() === "GET" && ["fetch", "xhr"].includes(request.resourceType());

/**
 * The first answers of the server. As long as nobody knows which lists move, it keeps all of them and gives each of
 * them again. Then it gives only those that move.
 */
export class FirstAnswers {
  readonly all: FirstAnswer[];
  private paths: Set<string> | undefined;
  /** What came first in this run, of the lists that are not given from before. */
  private readonly now: FirstAnswer[] = [];
  private isRepeating = false;

  constructor(all: FirstAnswer[] = [], moving?: string[]) {
    this.all = [...all];
    this.paths = moving && new Set(moving);
  }

  /** Gives only the lists at these addresses from now on. */
  only(moving: string[]) {
    this.paths = new Set(moving);
  }

  /**
   * For a comparison: every other list is asked for once, and all pages of this run get that answer. A row can leave its
   * list while the command goes on, such as a session that ends after five minutes, and what is behind it could not be
   * opened then. What a record knows of its lists stays apart.
   */
  repeating(): FirstAnswers {
    const { paths } = this;
    const all = new FirstAnswers(this.all, paths && [...paths]);
    all.isRepeating = true;
    return all;
  }

  /** Nobody knows yet which lists move. */
  get isKeeping(): boolean {
    return this.paths === undefined;
  }

  /** The addresses whose first answers are given, each without what stands after its question mark. */
  get moving(): string[] {
    return [...(this.paths ?? [])].sort();
  }

  /** Every address that was asked for. */
  get asks(): string[] {
    return [...new Set(this.all.map((one) => one.ask))];
  }

  isMoving(ask: string): boolean {
    return this.paths?.has(pathOf(ask)) ?? false;
  }

  /** The lists that move, as they were at first. */
  get lists(): List[] {
    const { kept } = this;
    return kept
      .filter(({ ask }, at) => kept.findIndex((one) => one.ask === ask) === at)
      .flatMap(({ ask, text }) => listsIn(ask, JSON.parse(text)));
  }

  /** What has to be kept, so that a comparison can give it again. */
  get kept(): FirstAnswer[] {
    return this.all.filter((one) => this.isMoving(one.ask));
  }

  /**
   * The addresses at which the server has other records now than at first. One with another question can be the reason
   * for what a page does with this one, so the whole address counts: a session that ends goes from one list to another.
   */
  movedSince(now: Map<string, unknown>): string[] {
    const moved = this.all.filter(
      ({ ask, text }) => now.has(ask) && isOtherList(JSON.parse(text), now.get(ask)),
    );
    return [...new Set(moved.map((one) => pathOf(one.ask)))].sort();
  }

  /** For the windows of an application that starts at this address. */
  at(start: string): Given {
    return {
      find: (request) => {
        const ask = isData(request) && askOf(request.url(), start);
        return ask ? this.find({ ask, by: byOf(request), on: Date.now() }) : undefined;
      },
      listen: (context) => {
        if (!this.isKeeping && !this.isRepeating) return;
        context.on("requestfinished", (request) => {
          this.keep(request, start).catch(() => undefined);
        });
      },
    };
  }

  private find(wanted: Pick<FirstAnswer, "ask" | "by" | "on">): FirstAnswer | undefined {
    const isGiven = this.isKeeping || this.isMoving(wanted.ask);
    for (const kept of [isGiven ? this.all : [], this.now]) {
      const all = kept.filter(
        (one) => one.by === wanted.by && pathOf(one.ask) === pathOf(wanted.ask),
      );
      const found =
        all.find((one) => one.ask === wanted.ask) ?? all.find((one) => isSameAsk(one, wanted));
      if (found) return found;
    }
    return undefined;
  }

  private async keep(request: Request, start: string) {
    const ask = isData(request) && askOf(request.url(), start);
    if (!ask) return;
    const own = { ask, by: byOf(request), on: Date.now() };
    if (this.find(own)) return;
    const answer = await request.response();
    const headers = (await answer?.allHeaders()) ?? {};
    if (answer?.status() !== 200 || !/json/.test(headers["content-type"] ?? "")) return;
    const text = await answer.text();
    if (text.length > large || isPassing.some((one) => one.test(text))) return;
    if (recordsIn(JSON.parse(text)).size === 0 || this.find(own)) return;
    (this.isKeeping ? this.all : this.now).push({
      ...own,
      headers: Object.fromEntries(Object.entries(headers).filter(([name]) => isOfList.test(name))),
      text,
    });
  }
}

/** Writes down what the lists that move had at first, and gives back what the record says of it. */
export function writeFirsts(root: string, firsts: FirstAnswers): Moving | undefined {
  if (firsts.kept.length === 0) return undefined;
  const text = `${JSON.stringify(firsts.kept, null, 1)}\n`;
  write(root, firstsPath, text);
  return { paths: firsts.moving, sum: sha256(Buffer.from(text)) };
}

/** The same again. Nothing when the file is not that of this record. */
export function readFirsts(root: string, moving: Moving | undefined): FirstAnswers | undefined {
  if (!moving || !existsSync(join(root, firstsPath))) return undefined;
  const text = readFileSync(join(root, firstsPath), "utf8");
  if (sha256(Buffer.from(text)) !== moving.sum) return undefined;
  return new FirstAnswers(JSON.parse(text) as FirstAnswer[], moving.paths);
}

/**
 * The data of now beside that of the record. The pages are given the lists that move as they were, so these are taken
 * as they were here too. With other data behind the application they would name records that no other list has. Then
 * the pages are given what the server has now.
 */
export function dataNow(
  { lists, moving }: DataKept,
  now: Map<string, unknown>,
  firsts: FirstAnswers | undefined,
): { behind: Behind; lists: List[]; firsts?: FirstAnswers } {
  const live = [...now].flatMap(([ask, answer]) => listsIn(ask, answer));
  const behind = new Behind(lists, live, moving?.paths);
  if (!firsts || behind.isOther) return { behind, lists: live };
  const same = [...live.filter((one) => !firsts.isMoving(one.ask)), ...firsts.lists];
  return { behind: new Behind(lists, same, moving?.paths), lists: same, firsts };
}
