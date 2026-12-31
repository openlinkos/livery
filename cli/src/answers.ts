import { existsSync } from "node:fs";
import { join } from "node:path";
import { type Item, spotsText } from "./compare.ts";
import { drop, readDropped, today, undrop } from "./dropped.ts";
import { readJson } from "./files.ts";
import { flowsPath } from "./flows.ts";
import { groupsOf } from "./groups.ts";
import { paths, self, write } from "./project.ts";
import { count, list, short, someOf, UserError } from "./say.ts";
import { shapesIn } from "./summary.ts";

const answersPath = `${paths.record}/answers.json`;

/** What somebody has said about a thing that `livery compare` missed. */
export interface Answer {
  how: "found" | "dropped";
  why: string;
  on: string;
  /** The group with whose id it was given. The same id corrects it and takes it back. */
  group?: string;
}
export type Answers = Record<string, Answer>;

export const readAnswers = (root: string): Answers =>
  existsSync(join(root, answersPath)) ? readJson<Answers>(join(root, answersPath)) : {};

/** Nobody has answered it, and no other page of before shows it now. */
export const isOpen = (one: Item, answers: Answers) => !answers[one.id] && one.state !== "moved";

export interface AnswerWishes {
  /** Things that are left out on purpose. */
  drop?: string[] | undefined;
  /** Things that are there, in another place or in another form. */
  found?: string[] | undefined;
  why?: string | undefined;
  /** Things whose answer is taken back. */
  undo?: string[] | undefined;
}

/** Whether somebody answers what a comparison has asked, and nothing is compared. */
export const isAnswer = ({ drop: gone, found, undo }: AnswerWishes) =>
  [gone, found, undo].some((one) => one?.length);

/** Nothing is written down when some of an answer cannot be taken. Its words say that before anything else. */
export const notTaken = (words: string) => new UserError(`Not taken. ${words}`);

/** What goes out to the server has an address too, and it is that of no page: "PATCH /api/items/:one". */
const request = /\b(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS)\s+\S+/g;
/** An address that begins with a slash, and neither the end of a path nor what stands between two words. */
const address = /(?<![\w./<])\/[\w\-.~%:@$*{}<>[\]+&=?#/…]*/g;
/** What stands before the start page in a sentence. "Up / Down" has something else there. */
const toStart =
  /(?:^|[("'`,:;，：；（“在到和]|\b(?:on|at|of|in|to|from|and|or|page|address|is))\s*$/i;

/**
 * The addresses of pages in a sentence, as somebody writes them: "/orders/:one", or a whole one of an application that
 * runs on this machine or at `url`.
 */
export function addressesIn(text: string, url?: string): string[] {
  const own = url?.replace(/[?#].*$/, "").replace(/\/$/, "");
  const words = text.replace(request, " ").replace(/\bhttps?:\/\/[^\s"'`),;]+/g, (one) => {
    const path =
      own && (one === own || one.startsWith(`${own}/`))
        ? one.slice(own.length)
        : /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?(.*)$/.exec(one)?.[1];
    // With the question mark nobody takes the start page for a stroke between two words.
    return path === undefined ? " " : /^\/?\.?$/.test(path) ? "/?" : path;
  });
  const found = [...words.matchAll(address)].flatMap(({ 0: one, index }) => {
    const [path = ""] = one.split(/[?#]/);
    const isStroke =
      one === "/" && !toStart.test(words.slice(0, index)) && /[\s\w]/.test(words[index + 1] ?? "");
    if (isStroke || path.startsWith("//")) return [];
    // A full stop or a colon behind it belongs to the sentence.
    const clean = path.replace(/^\/[.:]+$/, "/").replace(/([^/.:…])[.:…]+$/, "$1");
    return [clean.replace(/(.)\/$/, "$1")];
  });
  return [...new Set(found)];
}

/** Whether a part of an address stands for the name of any object: ":one", "<id>", "{id}", "…". */
const isAny = (part = "") => /^(?::.+|\*+|…|\.{3}|<.+>|\{.+\}|\[.+\]|\$.+)$/.test(part);

/** Whether two addresses can be of one kind of page. The name of an object can stand for any other. */
function isLike(one: string, other: string): boolean {
  const [own, its] = [one.split("/"), other.split("/")];
  return (
    own.length === its.length &&
    own.every((part, at) => part === its[at] || (at > 1 && (isAny(part) || isAny(its[at]))))
  );
}

/** What is known of the application without opening it. */
interface Knowing {
  /** The kinds of pages that the last comparison has seen. One of an earlier version of the command does not say it. */
  shapes?: string[] | undefined;
  /** Where the application runs. Its pages can stand below a folder. */
  url?: string | undefined;
  /** The addresses of pages in the source. It is read only for an address that is not known otherwise. */
  routes: () => string[];
}

interface PagesNamed {
  /** The application has a page like that. */
  known: string[];
  /** Only the source names it. */
  written: string[];
  /** Neither of these has it. */
  unknown: string[];
}

/** Which pages a reason names, and what is known of them. */
export function pagesNamedIn(why: string, { shapes = [], url, routes }: Knowing): PagesNamed {
  const named: PagesNamed = { known: [], written: [], unknown: [] };
  const base = url ? new URL(url).pathname.replace(/\/$/, "") : "";
  for (const one of addressesIn(why, url)) {
    const below = base && `${one}/`.startsWith(`${base}/`) ? one.slice(base.length) || "/" : one;
    const known = [one, below].find((it) => shapes.some((shape) => isLike(it, shape)));
    if (known) named.known.push(known);
    else (routes().includes(below) ? named.written : named.unknown).push(below);
  }
  return named;
}

/** What was looked up of the pages that a reason names, and what was not. */
function checkedText({ known, written, unknown }: PagesNamed, isKnown: boolean): string {
  const [these, are] = [
    (all: string[]) => (all.length === 1 ? "this page" : "these pages"),
    (all: string[]) => (all.length === 1 ? "is" : "are"),
  ];
  if (!isKnown)
    return `Whether the application has ${these([...written, ...unknown])} was not checked, because an earlier version of the command made the last comparison. What you saw there was not checked either.`;
  return [
    ...(known.length > 0
      ? [`The application has ${these(known)}. What you saw there was not checked.`]
      : []),
    ...(written.length > 0
      ? [
          `${list(written)} ${are(written)} in the source, and the last comparison did not open ${written.length === 1 ? "it" : "them"}. So whether the application has ${these(written)} was not checked.`,
        ]
      : []),
    ...(unknown.length > 0
      ? [
          `Neither the last comparison nor the source knows ${list(unknown, "or")}, so that was not checked.`,
        ]
      : []),
  ].join(" ");
}

/** What is wrong with a reason for something that is said to be there. Nothing when it names a page of the application. */
function notWhere(
  id: string,
  why: string,
  { known, written, unknown }: PagesNamed,
  items: Item[],
  { shapes, url }: Knowing,
): UserError | undefined {
  const where = shapesIn(items.flatMap((one) => one.where));
  const was = where.length > 0 ? ` It was on ${someOf(where, 6)}.` : "";
  if (addressesIn(why, url).length === 0)
    return notTaken(
      `The reason names no page. Say on which page it is now, and what you saw there: ${self} compare --found ${id} --why "/address: what you saw there".${was} When you have not seen it, leave it open and say so to the person.`,
    );
  if (!shapes || known.length + written.length > 0) return undefined;
  const near = shapes.filter((one) =>
    unknown.some((it) => one !== "/" && one.split("/")[1] === it.split("/")[1]),
  );
  return notTaken(
    `The application has no page ${list(unknown, "or")}, as far as the last comparison and the source know.${near.length > 0 ? ` It has ${someOf(near, 6)}.` : was} When the command could not open the page, name the one that leads to it as well.`,
  );
}

/** Whether a reason says something beside the addresses in it. */
const isSentence = (why: string) =>
  why.length >= 8 && why.replace(address, "").replace(/[^\p{L}\p{N}]/gu, "").length > 2;

/** What the last comparison has asked about, and what is known of the application. */
export interface AskedBy extends Knowing {
  items: Item[];
  /** What nobody could open, as things that an answer can be given for. */
  unopened: Item[];
  /** The interfaces before and after the change. */
  from: string;
  to: string;
}

/**
 * Writes answers down, corrects them, or takes them back, and says what it did. Nothing is written when some of it
 * cannot be taken.
 */
export function takeAnswers(
  root: string,
  { drop: gone = [], found = [], undo = [], why = "" }: AnswerWishes,
  asked: AskedBy,
): { answers: Answers; said: string[] } {
  const before = readAnswers(root);
  const answers = { ...before };
  const { groups } = groupsOf(asked.items);
  const itemOf = (id: string) => [...asked.unopened, ...asked.items].find((one) => one.id === id);
  const inGroup = (id: string) => groups.find((one) => one.id === id)?.items ?? [];
  /** The things that got their answer with this id: that of the thing, or that of its group. */
  const givenWith = (id: string) =>
    before[id] ? [id] : Object.keys(before).filter((one) => before[one]?.group === id);
  const mustBeSome = (id: string, all: string[], otherwise: string): string[] => {
    if (all.length > 0) return all;
    const own = inGroup(id).filter((one) => before[one]);
    throw notTaken(
      own.length > 0
        ? `What is in ${id} has answers of its own. Name each by its id: ${list(own)}.`
        : otherwise,
    );
  };
  /** A thing by its own id, or everything in a group that is open, or else what was answered with this id before. */
  const named = (id: string): string[] => {
    if (itemOf(id)) return [id];
    const open = asked.items.filter((one) => inGroup(id).includes(one.id) && isOpen(one, answers));
    return mustBeSome(
      id,
      open.length > 0 ? open.map((one) => one.id) : givenWith(id),
      `${id} is nothing that the last comparison asked about, and it has no answer. Compare again: ${self} compare`,
    );
  };
  const nameOf = (id: string, all: string[]) =>
    all.includes(id) ? id : `${id} (${count(all.length, "thing")})`;
  const said: string[] = [];
  /** What is done to the list of what was left out, once it is known that all of it can be taken. */
  const changes: (() => void)[] = [];

  if (undo.length > 0) {
    const all = undo.map((id) =>
      mustBeSome(id, givenWith(id), `${id} has no answer that could be taken back.`),
    );
    for (const id of all.flat()) {
      delete answers[id];
      changes.push(() => undrop(root, id, before[id]?.why));
    }
    const isAsked = (id: string) => {
      const item = itemOf(id);
      return item !== undefined && isOpen(item, {});
    };
    const others = all.flat().filter((id) => !isAsked(id));
    const [has, is] = undo.length === 1 ? ["has", "is"] : ["have", "are"];
    said.push(
      `Taken back: ${list(undo.map((id, at) => nameOf(id, all[at] ?? [])))} ${has} no answer any more${
        others.length === 0
          ? `, and ${is} open again.`
          : `. The last comparison did not ask about ${list(others)}. The next one asks about what it misses.${others.length < all.flat().length ? ` Open again: ${list(all.flat().filter(isAsked))}.` : ""}`
      }`,
    );
  }

  const reason = why.trim();
  for (const [how, ids] of [
    ["dropped", gone],
    ["found", found],
  ] as const) {
    const [first] = ids;
    if (!first) continue;
    const all = ids.map(named);
    const items = all.flat().flatMap((id) => itemOf(id) ?? []);
    const flow = items.find((one) => one.layer === "flows");
    if (flow)
      throw notTaken(
        `"${flow.what}" is a flow, and no answer stands in for it. Correct the interface, or its steps in ${flowsPath}.`,
      );
    if (!isSentence(reason))
      throw notTaken(
        `Say it in a sentence that somebody understands who was not here: --why "${how === "found" ? "/orders: the new list says it in the head of each group" : "The new list has no groups, so there is nothing to count"}".`,
      );
    const pages = pagesNamedIn(reason, asked);
    const wrong = how === "found" && notWhere(first, reason, pages, items, asked);
    if (wrong) throw wrong;
    for (const [at, own] of all.entries())
      for (const id of own) {
        const old = before[id];
        const by = ids[at];
        const item = itemOf(id);
        const entry = item
          ? {
              id,
              what: item.what,
              ...(item.needs && { needs: item.needs }),
              where: [spotsText(item.where)],
              ...(item.signs && { signs: item.signs }),
              from: asked.from,
              to: asked.to,
            }
          : readDropped(root).find((one) => one.id === id && one.why === old?.why && !one.back);
        if (how === "dropped" && !entry)
          throw notTaken(
            `The last comparison did not ask about ${id}, so nobody can write down what is left out. Take its answer back, and compare again: ${self} compare --undo ${id}`,
          );
        answers[id] = { how, why: reason, on: today(), ...(by && by !== id && { group: by }) };
        changes.push(() => {
          undrop(root, id, old?.why);
          if (how === "dropped" && entry) drop(root, { ...entry, why: reason, on: today() });
        });
      }
    const names = list(ids.map((id, at) => nameOf(id, all[at] ?? [])));
    const where = [...pages.known, ...pages.written];
    const isOne = ids.length === 1;
    said.push(
      ...(how === "found"
        ? [
            `Taken: ${names} ${isOne ? "is" : "are"} found on ${someOf(where.length > 0 ? where : pages.unknown)}.`,
            checkedText(pages, asked.shapes !== undefined),
          ]
        : [
            `Taken: ${names} ${isOne ? "is" : "are"} left out.`,
            `The next change of style reads the reason in ${paths.dropped}.`,
          ]),
    );
    const reasons = new Set(all.flat().flatMap((id) => before[id]?.why ?? []));
    reasons.delete(reason);
    if (reasons.size > 0)
      said.push(`In place of: ${[...reasons].map((one) => `"${short(one, 200)}"`).join(", ")}`);
    const kept = ids
      .flatMap((id) => inGroup(id))
      .filter((id) => before[id] && !all.flat().includes(id));
    if (kept.length > 0)
      said.push(
        `${list(kept)} had ${kept.length > 1 ? "answers before and keep them" : "an answer before and keeps it"}.`,
      );
  }
  const own = [...gone, ...found];
  if (own.length > 0)
    said.push(
      `To correct ${own.length > 1 ? "one of them" : "it"}, answer once more with the same id. To take ${own.length > 1 ? "one" : "it"} back, so that it is open again: ${self} compare --undo ${own.length > 1 ? "<id>" : own[0]}`,
    );
  for (const change of changes) change();
  write(root, answersPath, answers);
  return { answers, said };
}
