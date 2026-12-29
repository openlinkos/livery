import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, normalize } from "node:path";
import { sha256 } from "./archive.ts";

/** The files in which an interface is written. */
const written = /\.(css|scss|less|ts|tsx|js|jsx|mjs|vue|svelte|astro|html)$/;
/** Folders with what is installed, built or hidden. */
export const skipped = /^(node_modules|dist|build|out|coverage|\..+)$/;
/** Whether `sources` would take a file with this path. */
export const isSource = (path: string) =>
  written.test(path) && !path.split("/").some((one) => skipped.test(one));

export interface Source {
  /** Relative to the folder it was looked for in, with forward slashes. */
  path: string;
  text: string;
}

/**
 * Every source file below the folders, without what is built, installed, hidden or in one of `without`. What `also`
 * names is no source and is given with them.
 */
export function sources(
  root: string,
  folders: string[],
  without: string[] = [],
  also?: RegExp,
): Source[] {
  const found = new Set<string>();
  const walk = (folder: string) => {
    for (const one of readdirSync(join(root, folder), { withFileTypes: true })) {
      const path = folder ? `${folder}/${one.name}` : one.name;
      if (skipped.test(one.name) || without.includes(path)) continue;
      if (one.isDirectory()) walk(path);
      else if (one.isFile() && (written.test(one.name) || also?.test(one.name))) found.add(path);
    }
  };
  for (const folder of folders) {
    const from = normalize(folder).split("\\").join("/").replace(/\/$/, "");
    if (!without.includes(from) && existsSync(join(root, from))) walk(from === "." ? "" : from);
  }
  return [...found].sort().map((path) => ({ path, text: readFileSync(join(root, path), "utf8") }));
}

/** The state of the source as one word. What was seen of the pages is only true as long as it is the same. */
export const keyOf = (root: string, folders: string[]) =>
  sha256(Buffer.from(JSON.stringify(sources(root, folders).map((one) => [one.path, one.text]))));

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
