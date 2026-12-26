// The files that a command writes, so that it can say what it does before it does it.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { count } from "./result.ts";

export interface Change {
  /** From the root of the project. */
  readonly file: string;
  /** Not there for a file that is new. */
  readonly before?: string;
  readonly after: string;
  /** What this is about, in a few words. */
  readonly what: string;
}

export function write(root: string, changes: readonly Change[]): void {
  for (const { file, after } of changes) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), after);
  }
}

export const read = (root: string, file: string) => readFileSync(join(root, file), "utf8");

export interface Hunk {
  /** Counted from 1, in the old text. */
  readonly line: number;
  readonly gone: readonly string[];
  readonly come: readonly string[];
}

/** Which lines are different. */
export function linesBetween(before = "", after = ""): readonly Hunk[] {
  const linesOf = (text: string) => (text === "" ? [] : text.replace(/\n$/, "").split("\n"));
  const [old, now] = [linesOf(before), linesOf(after)];
  let start = 0;
  while (start < old.length && start < now.length && old[start] === now[start]) start += 1;
  let end = 0;
  const most = Math.min(old.length, now.length) - start;
  while (end < most && old[old.length - 1 - end] === now[now.length - 1 - end]) end += 1;
  const a = old.slice(start, old.length - end);
  const b = now.slice(start, now.length - end);
  if (a.length === 0 && b.length === 0) return [];
  // Beyond this the table gets large, and a list of the lines would not be read anyway.
  if (a.length * b.length > 4e6) return [{ line: start + 1, gone: a, come: b }];
  const width = b.length + 1;
  const common = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      const at = i * width + j;
      const along = Math.max(common[at + width] ?? 0, common[at + 1] ?? 0);
      common[at] = a[i] === b[j] ? (common[at + width + 1] ?? 0) + 1 : along;
    }
  }
  const hunks: { line: number; gone: string[]; come: string[] }[] = [];
  let [i, j] = [0, 0];
  let hunk: (typeof hunks)[number] | undefined;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      hunk = undefined;
      i += 1;
      j += 1;
      continue;
    }
    if (!hunk) {
      hunk = { line: start + i + 1, gone: [], come: [] };
      hunks.push(hunk);
    }
    const at = i * width + j;
    const takesOld =
      j >= b.length || (i < a.length && (common[at + width] ?? 0) >= (common[at + 1] ?? 0));
    if (takesOld) {
      hunk.gone.push(a[i] ?? "");
      i += 1;
    } else {
      hunk.come.push(b[j] ?? "");
      j += 1;
    }
  }
  return hunks;
}

/** How many lines were taken out and how many were put in. */
export function sizeOf({ before, after }: Pick<Change, "before" | "after">) {
  const hunks = linesBetween(before, after);
  return {
    gone: hunks.reduce((sum, { gone }) => sum + gone.length, 0),
    come: hunks.reduce((sum, { come }) => sum + come.length, 0),
  };
}

/** The lines themselves, for `--dry-run`. A new file is shown whole. */
export function writeChange(change: Change): string {
  const { file, before, what } = change;
  const { gone, come } = sizeOf(change);
  const size = before === undefined ? `new, ${count(come, "line")}` : `-${gone} +${come}`;
  const lines = linesBetween(before, change.after).flatMap(({ line, gone, come }) => [
    ...(before === undefined ? [] : [`@@ ${line}`]),
    ...gone.map((text) => `-${text}`),
    ...come.map((text) => `+${text}`),
  ]);
  return `${file} (${size}): ${what}\n${lines.map((text) => `  ${text}\n`).join("")}`;
}
