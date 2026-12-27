import { type Source, sources, withoutComments } from "./files.ts";

/** What the tests of a project expect, by file. A change of style may give a test another way, and not another end. */
export type Expected = Record<string, string[]>;

const isTest = /(^|\/)(tests?|__tests__|e2e|cypress|specs?)\/|\.(test|spec|cy)\.\w+$/;
const begins =
  /\b(?:expect(?:\.soft|\.poll)?|assert(?:\.\w+)?)\s*\(|\.should\(|\b(?:test|it|describe)\.(?:skip|fixme|only)\s*\(/g;

/** From an opening bracket to the one that closes it, over what stands in quotes. */
function closing(text: string, from: number): number {
  let depth = 0;
  for (let at = from; at < text.length; at++) {
    const one = text[at] ?? "";
    if (one === '"' || one === "'" || one === "`") {
      for (at++; at < text.length && text[at] !== one; at++) if (text[at] === "\\") at++;
    } else if (one === "(") depth++;
    else if (one === ")" && --depth === 0) return at + 1;
  }
  return text.length;
}

/** Every expectation of a file as one line, such as `expect(row).toContainText("By sea")`. */
export function expectedIn(text: string): string[] {
  const clean = withoutComments(text);
  const found: string[] = [];
  let last = 0;
  for (const match of clean.matchAll(begins)) {
    if (match.index < last) continue;
    let end = closing(clean, match.index + match[0].length - 1);
    // What is skipped is told by its name. Its contents are found on their own.
    if (/^(?:test|it|describe)\./.test(match[0])) {
      const name = /\(\s*(["'`])((?:\\.|(?!\1).)*)\1/.exec(clean.slice(match.index, end))?.[2];
      found.push(`${match[0].replace(/\s*\($/, "")}: ${name ?? ""}`);
      continue;
    }
    for (;;) {
      const more = /^\s*\.\w+(\s*\()?/.exec(clean.slice(end, end + 200));
      if (!more) break;
      end = more[1] ? closing(clean, end + more[0].length - 1) : end + more[0].length;
    }
    last = end;
    found.push(
      clean
        .slice(match.index, end)
        .replace(/\s+/g, " ")
        .replace(/([([]) /g, "$1")
        .replace(/,? ([)\]])/g, "$1"),
    );
  }
  return found;
}

const testsOf = (root: string): Source[] =>
  sources(root, ["."]).filter((one) => isTest.test(one.path) && /\.[cm]?[jt]sx?$/.test(one.path));

export const expectedOf = (root: string): Expected =>
  Object.fromEntries(testsOf(root).map((one) => [one.path, expectedIn(one.text)]));

export interface Relaxed {
  path: string;
  /** Expectations that the file had and has no more. */
  gone: string[];
  /** Expectations that it has now and had not. */
  now: string[];
}

const less = (all: string[], without: string[]) => {
  const left = [...without];
  return all.filter((one) => {
    const at = left.indexOf(one);
    if (at < 0) return true;
    left.splice(at, 1);
    return false;
  });
};

/** Test files that expect something else than before. An expectation that is only new asks for more and is left out. */
export const relaxed = (before: Expected, after: Expected): Relaxed[] =>
  Object.entries(before).flatMap(([path, all]) => {
    const own = after[path] ?? [];
    const [gone, now] = [less(all, own), less(own, all)];
    const isSkipped = now.some((one) => /^(test|it|describe)\.(skip|fixme|only)/.test(one));
    return gone.length > 0 || isSkipped ? [{ path, gone, now }] : [];
  });
