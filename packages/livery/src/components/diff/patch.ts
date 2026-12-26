import { linesOf, type Row, replaced, type Stretch, stretches, whole } from "./compare.ts";

/** What a patch says of its file. */
export interface Patch {
  readonly rows: readonly Row[];
  readonly stretches: readonly Stretch[];
  /** The whole file came or went. */
  readonly file?: "created" | "deleted" | undefined;
  /** The file differs, and it has no lines. */
  readonly binary: boolean;
}

/** Why a patch cannot be read, for the person who writes the project. */
export class Unreadable extends Error {}

interface Line {
  readonly sign: "-" | "+" | " ";
  readonly text: string;
  /** The text ends with it, without a line break. */
  readonly unended: boolean;
}

const headOfHunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@(.*)$/;
const another = "begins another file. Give each file a `Diff` of its own";

/**
 * Reads a unified diff of one file, with or without the lines of Git above it. Nothing is passed
 * over in silence, because people decide by what they see here: what is not understood throws
 * `Unreadable`, and the patch is then shown as it came.
 */
export function read(patch: string): Patch {
  const lines = linesOf(patch);
  let at = 0;
  const fail = (why: string): never => {
    throw new Unreadable(`line ${at + 1} ${why}`);
  };

  /** What stands above the first hunk. Every tool writes something else there. */
  const head = () => {
    const file: { file?: Patch["file"]; binary: boolean } = { binary: false };
    const named = new Set<string>();
    for (; at < lines.length && !lines[at]?.startsWith("@@"); at++) {
      const line = lines[at] ?? "";
      const [name] = /^(diff --git|Index:|---|\+\+\+)(?= )/.exec(line) ?? [];
      if (name && named.has(name)) fail(another);
      if (!name && named.size > 0 && /^[-+ ]/.test(line)) fail("stands outside of a hunk");
      if (name) named.add(name);
      if (/^(new file mode |--- \/dev\/null)/.test(line)) file.file = "created";
      if (/^(deleted file mode |\+\+\+ \/dev\/null)/.test(line)) file.file = "deleted";
      if (/^(Binary files .* differ|GIT binary patch)$/.test(line)) {
        at = lines.length;
        return { ...file, binary: true };
      }
    }
    if (at > 0 && at === lines.length && named.size === 0) {
      at = 0;
      fail("names no file, and no hunk follows");
    }
    return file;
  };

  /** The lines under the head of a hunk, which says how many there are of each text. */
  const body = (olds: number, news: number): readonly Line[] => {
    const found: Line[] = [];
    while (olds > 0 || news > 0) {
      const line = lines[at] ?? fail("is missing: the hunk says that it has more lines");
      // Some tools take the space away from an empty line.
      const [sign = " "] = line;
      if (sign !== "-" && sign !== "+" && sign !== " ") {
        return fail("begins with none of “ ”, “-” and “+”");
      }
      if (sign !== "+") olds--;
      if (sign !== "-") news--;
      if (olds < 0 || news < 0) fail("is one more than the head of its hunk says");
      at++;
      const unended = lines[at]?.startsWith("\\") ?? false;
      if (unended) at++;
      found.push({ sign, text: line.slice(1), unended });
    }
    return found;
  };

  const { file, binary } = head();
  const rows: Row[] = [];
  const all: Stretch[] = [];
  /** The line of the older text that comes after the last hunk. */
  let next = 1;
  while (at < lines.length) {
    const line = lines[at] ?? "";
    // The signature of a patch that was sent as a letter.
    if (/^-- ?$/.test(line)) break;
    if (line === "") {
      at++;
      continue;
    }
    if (/^(diff |Index: |--- )/.test(line)) fail(another);
    const [, before, olds = "1", after, news = "1", section = ""] =
      headOfHunk.exec(line) ?? fail("is no head of a hunk, such as `@@ -1,3 +1,4 @@`");
    // A text without a line in the hunk is there with the number of the line above it.
    const first = Number(before) + (olds === "0" ? 1 : 0);
    if (first < next) fail("goes back behind the hunk above it");
    if (first > next) all.push({ kind: "gap", first: next, count: first - next, section });
    next = first + Number(olds);
    at++;
    const hunk = rowsOf(body(Number(olds), Number(news)), first, Number(after));
    all.push(...stretches(hunk));
    for (const row of hunk) rows.push(row);
  }
  return { rows, stretches: all, file, binary };
}

/** Gives the lines of a hunk their places in the two texts, and pairs those that were changed. */
function rowsOf(lines: readonly Line[], before: number, after: number): readonly Row[] {
  const rows: Row[] = [];
  /** The lines with this sign from here on. */
  const run = (from: number, sign: Line["sign"]) => {
    let to = from;
    while (lines[to]?.sign === sign) to++;
    return lines.slice(from, to);
  };
  let [left, right] = [before, after];
  for (let at = 0; at < lines.length; ) {
    const same = run(at, " ");
    for (const { text, unended } of same) {
      rows.push({ kind: "same", before: left++, after: right++, pieces: whole(text), unended });
    }
    at += same.length;
    const old = run(at, "-");
    const now = run(at + old.length, "+");
    for (const row of replaced(old, now, left, right)) rows.push(row);
    left += old.length;
    right += now.length;
    at += old.length + now.length;
  }
  return rows;
}
