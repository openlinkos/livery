import { once, specification } from "../documents.ts";
import type { View } from "../place.ts";
import type { Element, Node } from "../tree.ts";
import { patterns } from "./patterns.ts";

/** One pattern, as docs/spec/patterns.md has it. */
export interface Pattern {
  readonly id: string;
  readonly title: string;
  /** What somebody asks who needs it. */
  readonly question: string;
  /** The names of the screens of the console that show it, the most telling one first. */
  readonly screens: readonly string[];
  /** When it is used and with which components, what holds, and what not to do. */
  readonly nodes: readonly Node[];
}

const textOf = (node: Node): string =>
  typeof node === "string" ? node : node[2].map(textOf).join("");
const isElement = (node: Node): node is Element => typeof node !== "string";

function* inside(node: Node): Generator<Element> {
  if (!isElement(node)) return;
  yield node;
  for (const one of node[2]) yield* inside(one);
}
const all = (nodes: readonly Node[], tag: string) =>
  nodes.flatMap((node) => [...inside(node)].filter((one) => one[0] === tag));

/** The document says at the start which question leads to which pattern, and in each its screens. */
export const patternsIn = once(async (language: View["language"]): Promise<readonly Pattern[]> => {
  const nodes = (await specification.find(({ id }) => id === "patterns")?.load(language)) ?? [];
  const questions = new Map(
    all(nodes, "tr").flatMap((row) => {
      const [question, answer] = row[2];
      const [link] = answer ? all([answer], "a") : [];
      const id = link?.[1]?.href?.split("#")[1];
      return question && id ? [[id, textOf(question)] as const] : [];
    }),
  );
  const starts = nodes.flatMap((node, place) =>
    isElement(node) && node[0] === "h2" ? [place] : [],
  );
  return patterns.flatMap(({ id, title }) => {
    const start = starts.find((place) => (nodes[place] as Element)[1]?.id === id);
    if (start === undefined) return [];
    const own = nodes.slice(
      start + 1,
      starts.find((place) => place > start),
    );
    const last = own.at(-1);
    return [
      {
        id,
        title: title(language),
        question: questions.get(id) ?? "",
        screens: last ? all([last], "code").map(textOf) : [],
        nodes: own.slice(0, -1),
      },
    ];
  });
});
