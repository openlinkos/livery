// Applies what a release declares to the files of a project: other names where there is no doubt, and
// a list of the places where somebody has to look.
import { type Change, read } from "./changes.ts";
import { type Declared, nameOfEntry } from "./declared.ts";
import { codeReader, inText, inTokens, type Place, type Sought } from "./places.ts";
import { filesOf } from "./project.ts";
import { type Edit, edited, placesIn } from "./source.ts";

const code = /\.[cm]?[jt]sx?$/;
const sheet = /\.(css|scss|sass|less)$/;
const tokens = /\.json$/;
const others = /(^|\/)(package(-lock)?|livery|livery-baseline|tsconfig[\w.-]*)\.json$/;

/** Something that was renamed, and how often. */
export interface Applied {
  readonly version: string;
  readonly what: string;
  readonly to: string;
  readonly places: number;
}

/** Something that somebody has to decide, and where. */
export interface Open {
  readonly version: string;
  readonly what: string;
  /** What to do. */
  readonly how: string;
  readonly places: readonly {
    readonly file: string;
    readonly line: number;
    readonly why?: string;
  }[];
}

export interface Outcome {
  readonly changes: readonly Change[];
  readonly applied: readonly Applied[];
  readonly open: readonly Open[];
}

export interface Step {
  readonly version: string;
  readonly entries: readonly Declared[];
}

const soughtIn = (entry: Declared): Sought | undefined => {
  if ("rename" in entry) return { kind: entry.rename, in: entry.in, name: entry.from };
  if (entry.decide === "note" || !entry.name) return undefined;
  return { kind: entry.decide, in: entry.in, name: entry.name };
};

/** The places in one file, whatever it is written in. */
function readerFor(file: string, text: string): (sought: Sought) => readonly Place[] {
  if (code.test(file)) return codeReader(file, text);
  if (sheet.test(file)) return (sought) => inText(text, sought);
  return (sought) => inTokens(text, sought);
}

/** Goes through the releases one after the other. In one release everything happens at once. */
export function apply(root: string, steps: readonly Step[]): Outcome {
  const files = filesOf(root, /\.([cm]?[jt]sx?|css|scss|sass|less|json)$/).filter(
    (file) => !others.test(file) && (tokens.test(file) || code.test(file) || sheet.test(file)),
  );
  const now = new Map(files.map((file) => [file, read(root, file)]));
  const before = new Map(now);
  const applied: Applied[] = [];
  const open: Open[] = [];

  for (const { version, entries } of steps) {
    const edits = new Map<string, Edit[]>();
    const readers = [...now].map(([file, text]) => {
      const mentions = /livery|--lv-|"\$value"/.test(text);
      return { file, text, find: mentions ? readerFor(file, text) : () => [] };
    });
    for (const entry of entries) {
      const sought = soughtIn(entry);
      const what = nameOfEntry(entry);
      if (!sought) {
        if ("what" in entry) open.push({ version, what: "", how: entry.what, places: [] });
        continue;
      }
      let count = 0;
      const places: { file: string; line: number; why?: string }[] = [];
      for (const { file, text, find } of readers) {
        const placeOf = placesIn(text);
        for (const { start, write, why } of find(sought)) {
          if ("rename" in entry && write) {
            edits.set(file, [...(edits.get(file) ?? []), ...write(entry.to)]);
            count += 1;
            continue;
          }
          const { line } = placeOf(start);
          // Several of them in one line are one place to look at.
          if (places.some((one) => one.file === file && one.line === line)) continue;
          places.push({ file, line, ...(why && { why }) });
        }
      }
      if ("rename" in entry && count > 0)
        applied.push({ version, what, to: entry.to, places: count });
      if (places.length > 0) {
        const how = "rename" in entry ? `It is called ${entry.to} now.` : entry.what;
        open.push({ version, what, how, places });
      }
    }
    for (const [file, found] of edits) now.set(file, edited(now.get(file) ?? "", found));
  }
  const changes = files.flatMap((file): readonly Change[] => {
    const [old = "", after = ""] = [before.get(file), now.get(file)];
    return old === after ? [] : [{ file, before: old, after, what: "has the new names" }];
  });
  return { changes, applied, open };
}
