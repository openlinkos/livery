import { existsSync } from "node:fs";
import { join } from "node:path";
import { readJson } from "./files.ts";
import { paths, write } from "./project.ts";

/** One thing that a change of style left out. */
export interface Dropped {
  /** The name under which `livery compare` gave it, and gives it again. */
  id: string;
  /** What it was, as a person would say it. */
  what: string;
  /** The capability of a style that it needs, when there is one. */
  needs?: string;
  /** Where it was, such as "/loans at 1440". */
  where: string[];
  why: string;
  /** What shows that it is there. */
  signs?: string[];
  /** The styles between which it was left out. */
  from: string;
  to: string;
  on: string;
  /** The day on which a later change was found to have it again. */
  back?: string;
}

export const readDropped = (root: string): Dropped[] =>
  existsSync(join(root, paths.dropped)) ? readJson<Dropped[]>(join(root, paths.dropped)) : [];

export const today = () => new Date().toISOString().slice(0, 10);

/** Writes down what is left out. The same thing in a later change is a new entry, so that nothing is lost. */
export function drop(root: string, one: Dropped) {
  const all = readDropped(root).filter(
    (it) => !(it.id === one.id && it.from === one.from && it.to === one.to && !it.back),
  );
  write(root, paths.dropped, [...all, one]);
}

/** What was left out with this reason was not left out after all, or gets another reason. */
export function undrop(root: string, id: string, why: string | undefined) {
  const all = readDropped(root);
  const others = all.filter((one) => one.id !== id || one.why !== why || one.back);
  if (others.length < all.length) write(root, paths.dropped, others);
}

/** Marks what is there again. */
export function markBack(root: string, isBack: (one: Dropped) => boolean): Dropped[] {
  const all = readDropped(root);
  const back = all.filter((one) => !one.back && isBack(one));
  if (back.length > 0)
    write(
      root,
      paths.dropped,
      all.map((one) => (back.includes(one) ? { ...one, back: today() } : one)),
    );
  return back;
}
