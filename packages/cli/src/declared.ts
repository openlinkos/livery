// What a release says about its changes as data, in its changelog. docs/contributing/releasing.md has
// the rules for whoever writes it.
import { exitCode, Stop } from "./result.ts";

/** What can get another name, with what `in` says about it. */
export const kinds = {
  component: "A component",
  function: "A function or a type",
  prop: "A prop. `in` is the component, or for a field of its entries the way there: `Table.columns`",
  value: "A word that a prop takes. `in` is the way there: `Button.intent`",
  part: "A part of a component, as in `data-livery`",
  state: "A state. `in` is the component, when it is not renamed everywhere",
  token: "A token role",
  icon: "An icon",
} as const;
export type Kind = keyof typeof kinds;

export interface Rename {
  readonly rename: Kind;
  readonly in?: string;
  readonly from: string;
  readonly to: string;
}

/** What nobody can decide but the project. */
export interface Decide {
  readonly decide: Kind | "note";
  readonly in?: string;
  /** What is gone or means something else. A note has none, and is always shown. */
  readonly name?: string;
  /** What to do, in a sentence or two. */
  readonly what: string;
}
export type Declared = Rename | Decide;

/** Says what is wrong with an entry, or nothing. */
export function mistakeIn(entry: unknown): string | undefined {
  if (typeof entry !== "object" || entry === null) return "an entry is an object";
  const { rename, decide, in: within, ...rest } = entry as Record<string, unknown>;
  const kind = rename ?? decide;
  const known = Object.hasOwn(kinds, String(kind)) || (decide === "note" && !rename);
  if (!known) return `"${kind}" is none of ${Object.keys(kinds).join(", ")}`;
  if (rename && decide) return "an entry is either a rename or a decide";
  const wanted = rename ? ["from", "to"] : decide === "note" ? ["what"] : ["name", "what"];
  for (const key of wanted) {
    if (typeof rest[key] !== "string" || rest[key] === "") return `"${kind}" needs "${key}"`;
  }
  const strange = Object.keys(rest).find((key) => !wanted.includes(key));
  if (strange) return `"${strange}" is unknown in "${kind}"`;
  if ((kind === "prop" || kind === "value") && typeof within !== "string")
    return `"${kind}" needs "in"`;
  return undefined;
}

const block = /^([ \t]*)```json livery[ \t]*\r?\n([\s\S]*?)^\1```/gm;

/** The entries of all blocks in a text. A mistake in one of them stops everything. */
export function declaredIn(text: string, where: string): readonly Declared[] {
  return [...text.matchAll(block)].flatMap(([, , json = ""]) => {
    let entries: unknown;
    try {
      entries = JSON.parse(json);
    } catch (error) {
      throw new Stop(`${where}: ${(error as Error).message}`, exitCode.failed);
    }
    if (!Array.isArray(entries)) throw new Stop(`${where}: a block is a list of entries`);
    return entries.map((entry): Declared => {
      const mistake = mistakeIn(entry);
      if (!mistake) return entry as Declared;
      // A newer release may declare what this version of the command does not know.
      const what = `This command cannot read ${JSON.stringify(entry)}: ${mistake}.`;
      return { decide: "note", what };
    });
  });
}

/** The same said by several packages counts once. */
export function withoutTwins(entries: readonly Declared[]): readonly Declared[] {
  return [...new Map(entries.map((entry) => [JSON.stringify(entry), entry])).values()];
}

/** `prop kind of Button`, for a person. */
export function nameOfEntry(entry: Declared): string {
  const [kind, name] =
    "rename" in entry ? [entry.rename, entry.from] : [entry.decide, entry.name ?? ""];
  return `${kind} ${name}${entry.in ? ` of ${entry.in}` : ""}`.trim();
}
