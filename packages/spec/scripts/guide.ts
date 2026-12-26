// What the documents say about using a component and answering a question, as data: for a program that
// tells an agent which component it needs, without giving it the whole page to read.
import { readFileSync } from "node:fs";

/** When a component is the right one, when it is not, and how it is written. */
export interface UsageGuide {
  readonly when: readonly string[];
  /** What it is not for, and what is. `use` is text with the names of components in it. */
  readonly instead: readonly { readonly for: string; readonly use: string }[];
  /** The shortest example of the page that is a whole one. */
  readonly example: string;
  /** What people get wrong. */
  readonly rules: readonly string[];
}

/** A question that several components answer together. */
export interface PatternGuide {
  readonly id: string;
  readonly title: string;
  readonly question: string;
  readonly when: string;
  readonly with: string;
  readonly rules: readonly string[];
  readonly not: string;
  readonly screens: readonly string[];
}

/** Without the addresses of links, which lead nowhere from an answer. */
const textOf = (file: URL) =>
  readFileSync(file, "utf8").replace(/(?<!!)\[([^\]\n]+)\]\([^)\s]+\.md[^)\s]*\)/g, "$1");

/** The text under each heading of level 2. */
function sectionsOf(file: URL): ReadonlyMap<string, string> {
  const [, ...sections] = textOf(file).split(/^## /m);
  return new Map(
    sections.map((text) => {
      const end = text.indexOf("\n");
      return [text.slice(0, end).trim(), text.slice(end).trim()];
    }),
  );
}

const listIn = (text = "") => [...text.matchAll(/^- (.+)$/gm)].map(([, entry = ""]) => entry);
const rowsIn = (text = "") =>
  [...text.matchAll(/^\| (.+) \|$/gm)].map(([, row = ""]) => row.split(/(?<!\\) \| /)).slice(2);
const linesOf = (code: string) => code.split("\n").length;

/** One that is short enough is the first: it shows the most common case. */
function exampleIn(text = ""): string {
  const all = [...text.matchAll(/^```tsx\n(.*?)\n```$/gms)].map(([, code = ""]) => code);
  const [first = ""] = all;
  const [shortest = first] = all.toSorted((a, b) => linesOf(a) - linesOf(b));
  return linesOf(first) <= 12 ? first : shortest;
}

export function usageOf(file: URL): UsageGuide {
  const sections = sectionsOf(file);
  return {
    when: listIn(sections.get("When to use")),
    instead: rowsIn(sections.get("When not to use")).map(([what = "", use = ""]) => ({
      for: what,
      use,
    })),
    example: exampleIn(sections.get("Examples")),
    rules: listIn(sections.get("Do and do not")),
  };
}

export function patternsIn(file: URL): readonly PatternGuide[] {
  const text = readFileSync(file, "utf8");
  const sections = sectionsOf(file);
  return [...text.matchAll(/^\| (.+?) \| \[(.+?)\]\(#(.+?)\) \|$/gm)].map(
    ([, question = "", title = "", id = ""]) => {
      const section = sections.get(title);
      if (!section) throw new Error(`patterns.md has no section "${title}"`);
      const [, when = "", components = ""] =
        /^\*\*When:\*\* (.+?) \*\*With:\*\* (.+)$/m.exec(section) ?? [];
      return {
        id,
        title,
        question,
        when,
        with: components,
        rules: [...rowsIn(section).map((cells) => cells.join(": ")), ...listIn(section)],
        not: /^\*\*Not:\*\* (.+)$/m.exec(section)?.[1] ?? "",
        screens: [...(/^Screens: (.+)$/m.exec(section)?.[1] ?? "").matchAll(/`(.+?)`/g)].map(
          ([, screen = ""]) => screen,
        ),
      };
    },
  );
}
