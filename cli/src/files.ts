import { globSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

/** The files in which an interface is written. */
const written = "**/*.{css,scss,less,ts,tsx,js,jsx,mjs,vue,svelte,astro,html}";
const skipped = /(^|\/)(node_modules|dist|build|out|coverage|\.[^/]+)(\/|$)/;

export interface Source {
  /** Relative to the folder it was looked for in, with forward slashes. */
  path: string;
  text: string;
}

/** Every source file below the folders, without what is built, installed, hidden or in one of `without`. */
export function sources(root: string, folders: string[], without: string[] = []): Source[] {
  const seen = new Set<string>();
  for (const folder of folders)
    for (const file of globSync(join(folder, written), { cwd: root })) {
      const path = relative(root, join(root, file)).split(sep).join("/");
      if (skipped.test(path) || without.some((one) => path === one || path.startsWith(`${one}/`)))
        continue;
      seen.add(path);
    }
  return [...seen].sort().map((path) => ({ path, text: readFileSync(join(root, path), "utf8") }));
}

export const readJson = <Value>(path: string): Value =>
  JSON.parse(readFileSync(path, "utf8")) as Value;

/** The text with every comment replaced by blanks, so that the lines keep their numbers. */
export const withoutComments = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\/|(?<![:\\])\/\/[^\n]*/g, (comment) =>
    comment.replace(/[^\n]/g, " "),
  );

export interface Finding {
  path: string;
  line: number;
  words: string;
}

/** Every place in the files where the pattern is found. */
export function find(
  files: Source[],
  pattern: RegExp,
  words: (match: RegExpExecArray) => string | null,
): Finding[] {
  return files.flatMap(({ path, text }) => {
    const clean = withoutComments(text);
    return [...clean.matchAll(new RegExp(pattern, "gm"))].flatMap((match) => {
      const said = words(match);
      return said === null
        ? []
        : [{ path, line: clean.slice(0, match.index).split("\n").length, words: said }];
    });
  });
}

/** Every custom property that the files declare. */
export const declared = (files: Source[]) =>
  new Set(
    files.flatMap(({ text }) =>
      [...withoutComments(text).matchAll(/(?<![\w-])(--[\w-]+)["']?\s*\]?\s*:/g)].map(
        (match) => match[1] ?? "",
      ),
    ),
  );

export const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The texts as one pattern. The name of a value has to end where the text ends. */
export const anyOf = (texts: string[]) =>
  new RegExp(
    texts.map((one) => `${escaped(one)}${one.startsWith("--") ? "(?![\\w-])" : ""}`).join("|"),
  );
