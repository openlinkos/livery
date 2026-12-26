// Finds what a question is about, by the words of the specification.
import type { ComponentName } from "@openlinkos/livery-spec";
import type { Pattern, Specification } from "./specification.ts";

/** Words that stand in every question. */
const idle = new Set(
  (
    "a an and any are as at be button by can component could do does for from get have how i if in is " +
    "it its let me my of on one or page should show so something that the their them there they thing " +
    "this to ui use used user users want we what when where which who will with you people person"
  ).split(" "),
);

/** The part of a word that stays the same: `deleting`, `deleted` and `deletes` are one. */
const stem = (word: string) =>
  word.length < 4
    ? word
    : word.replace(/ies$/, "y").replace(/(?:ations?|ings?|ions?|ers?|ed|es|s|e)$/, "");

export const wordsOf = (text: string): readonly string[] =>
  text
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);

const stems = (text: string) =>
  wordsOf(text)
    .filter((word) => !idle.has(word))
    .map(stem);

/** Text with what a word in it is worth. */
type Field = readonly [text: string, worth: number];

interface Entry<Kind> {
  readonly item: Kind;
  readonly worth: ReadonlyMap<string, number>;
}

function entry<Kind>(item: Kind, fields: readonly Field[]): Entry<Kind> {
  const worth = new Map<string, number>();
  for (const [text, value] of fields) {
    // A word counts once in a text, or long texts would win.
    for (const word of new Set(stems(text))) worth.set(word, (worth.get(word) ?? 0) + value);
  }
  return { item, worth };
}

export interface Hit<Kind> {
  readonly item: Kind;
  readonly score: number;
}

function ranked<Kind>(entries: readonly Entry<Kind>[], question: string): readonly Hit<Kind>[] {
  const asked = [...new Set(stems(question))];
  // A word that stands in few entries says more than one that stands in most.
  const rarity = asked.map((word) => {
    const having = entries.filter(({ worth }) => worth.has(word)).length;
    return Math.log(1 + entries.length / (1 + having));
  });
  return entries
    .map(({ item, worth }) => {
      const parts = asked.map((word, at) => (worth.get(word) ?? 0) * (rarity[at] ?? 0));
      const met = parts.filter((part) => part > 0).length;
      // What answers all of the question comes before what answers one word of it very well.
      const share = asked.length > 0 ? met / asked.length : 0;
      return { item, score: parts.reduce((sum, part) => sum + part, 0) * share };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);
}

export function componentsAbout(
  { components, usage }: Specification,
  question: string,
): readonly Hit<ComponentName>[] {
  const names = Object.keys(components) as ComponentName[];
  // “Instead of a button for: going to an object. Use: Link” says something about `Link`.
  const sentTo = new Map<string, string[]>();
  for (const { instead } of Object.values(usage)) {
    for (const { for: what, use } of instead) {
      for (const [, name = ""] of use.matchAll(/`(\w+)`/g)) {
        sentTo.set(name, [...(sentTo.get(name) ?? []), what]);
      }
    }
  }
  const entries = names.map((name) => {
    const { summary, props } = components[name];
    const { names: others, when } = usage[name];
    return entry(name, [
      [name, 10],
      ...others.map((other): Field => [other, 6]),
      [summary, 5],
      [when.join(" "), 3],
      [(sentTo.get(name) ?? []).join(" "), 3],
      [Object.keys(props).join(" "), 1],
      [
        Object.values(props)
          .map(({ description }) => description)
          .join(" "),
        0.5,
      ],
    ]);
  });
  const plain = wordsOf(question).join(" ");
  const said = names.filter((name) =>
    usage[name].names.some((other) => ` ${plain} `.includes(` ${other} `) && other.length > 2),
  );
  // Another name of a component, said in full, is more than words that happen to stand in it.
  return ranked(entries, question)
    .map(({ item, score }) => ({ item, score: said.includes(item) ? score * 1.5 : score }))
    .sort((a, b) => b.score - a.score);
}

export const patternsAbout = (
  { patterns }: Specification,
  question: string,
): readonly Hit<Pattern>[] =>
  ranked(
    patterns.map((pattern) =>
      entry(pattern, [
        [pattern.title, 8],
        [pattern.question, 6],
        [pattern.when, 4],
        [pattern.rules.join(" "), 1],
      ]),
    ),
    question,
  );
