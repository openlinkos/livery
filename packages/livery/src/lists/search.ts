import { type Group, inGroups } from "./groups.ts";

/** More entries than this nobody reads, and the browser would be slow with thousands. */
export const most = 100;

/** What can be found, and by what. */
export interface Searchable {
  readonly label: string;
  readonly description?: string | undefined;
  readonly group?: string | undefined;
  readonly keywords?: readonly string[] | undefined;
  /** Shown whatever was typed. */
  readonly always?: boolean | undefined;
}

/** Where in a label the typed words are: from one character up to, and without, another. */
export type Span = readonly [from: number, to: number];

export interface Found<Entry> {
  readonly entry: Entry;
  readonly spans: readonly Span[];
}

/** A text without case and accents, and for each of its characters the place in the original. */
interface Plain {
  readonly text: string;
  readonly places: readonly number[];
}

function plain(original: string): Plain {
  let text = "";
  const places: number[] = [];
  let place = 0;
  for (const character of original) {
    const simple = character.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
    text += simple;
    for (let unit = 0; unit < simple.length; unit++) places.push(place);
    place += character.length;
  }
  return { text, places: [...places, place] };
}

const isLetter = (character: string | undefined) => /[\p{L}\p{N}]/u.test(character ?? "");

/** Where a word stands in a text: best at its start, then at the start of a word. */
function locate(
  text: string,
  word: string,
): { readonly at: number; readonly score: number } | null {
  const first = text.indexOf(word);
  if (first === -1) return null;
  if (first === 0) return { at: 0, score: 4 };
  for (let at = first; at !== -1; at = text.indexOf(word, at + 1)) {
    if (!isLetter(text[at - 1])) return { at, score: 3 };
  }
  return { at: first, score: 2 };
}

/** An entry with its words made ready, so that this is not done again at every letter. */
export interface Prepared<Entry> {
  readonly entry: Entry;
  readonly label: Plain;
  readonly others: string;
}

export const prepare = <Entry extends Searchable>(
  entries: readonly Entry[],
): readonly Prepared<Entry>[] =>
  entries.map((entry) => ({
    entry,
    label: plain(entry.label),
    others: [entry.group, entry.description, ...(entry.keywords ?? [])]
      .map((other) => plain(other ?? "").text)
      .join("\n"),
  }));

function rate(
  { entry, label, others }: Prepared<Searchable>,
  words: readonly string[],
  typed: string,
) {
  // What starts with all that was typed is almost always what is meant.
  let score = label.text.startsWith(typed) ? 10 : 0;
  if (label.text === typed) score += 10;
  const spans: Span[] = [];
  for (const word of words) {
    const place = locate(label.text, word);
    if (place) {
      score += place.score;
      const from = label.places[place.at] ?? 0;
      const last = label.places[place.at + word.length - 1] ?? from;
      // Up to the next character of the original, which can be more than one place away.
      const to = label.places.find((other) => other > last) ?? entry.label.length;
      spans.push([from, to]);
    } else if (others.includes(word)) score += 1;
    else return null;
  }
  return { score, spans: joined(spans) };
}

/** In order, and without one that reaches into another. */
function joined(spans: readonly Span[]): readonly Span[] {
  const result: Span[] = [];
  for (const [from, to] of [...spans].sort((one, other) => one[0] - other[0])) {
    const last = result.at(-1);
    if (last && from <= last[1]) result[result.length - 1] = [last[0], Math.max(last[1], to)];
    else result.push([from, to]);
  }
  return result;
}

/**
 * The entries that have every typed word in their label, group, description or keywords, the best
 * first, in groups: a group stands where its best entry would. Nothing typed finds all of them in the
 * order given. Of these come the first ones, and how many there are.
 */
export function search<Entry extends Searchable>(
  entries: readonly Prepared<Entry>[],
  typed: string,
): { readonly groups: readonly Group<Found<Entry>>[]; readonly count: number } {
  const text = plain(typed.trim()).text;
  const words = text.split(/\s+/).filter(Boolean);
  const found = entries.flatMap((prepared) => {
    const { entry } = prepared;
    const rated = rate(prepared, words, text);
    if (rated) return [{ entry, ...rated }];
    return entry.always ? [{ entry, score: 0, spans: [] }] : [];
  });
  if (words.length > 0) found.sort((one, other) => other.score - one.score);

  const shown = found.slice(0, most).map(({ entry, spans }) => ({ entry, spans }));
  return { groups: inGroups(shown, ({ entry }) => entry.group), count: found.length };
}

/** A label cut into pieces, of which some were typed. */
export function pieces(
  label: string,
  spans: readonly Span[],
): readonly { readonly text: string; readonly typed: boolean }[] {
  const cut: { text: string; typed: boolean }[] = [];
  let at = 0;
  for (const [from, to] of spans) {
    if (from > at) cut.push({ text: label.slice(at, from), typed: false });
    cut.push({ text: label.slice(from, to), typed: true });
    at = to;
  }
  if (at < label.length) cut.push({ text: label.slice(at), typed: false });
  return cut;
}
