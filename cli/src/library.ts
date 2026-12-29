import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import type { Files } from "./archive.ts";
import { withoutComments } from "./files.ts";
import { isCopied } from "./store.ts";

/**
 * The type check of a project knows the methods of JavaScript up to a year, which `lib` or `target` in tsconfig.json
 * says. A style can use a method of a later year, and the type check then stops at a file of the style.
 */
const since: [number, RegExp][] = [
  [2024, /\b(?:Object|Map)\.groupBy[<(]|\bPromise\.withResolvers[<(]/],
  [2023, /\.(?:toSorted|toReversed|toSpliced|findLast|findLastIndex)[<(]/],
  [2022, /\.at\(|\bObject\.hasOwn\(/],
  [2021, /\.replaceAll\(/],
];

/** The year that the source of a style needs. */
export function yearOf(files: Files): number {
  const text = [...files]
    .filter(([path]) => isCopied(path) && /\.tsx?$/.test(path))
    .map(([, data]) => withoutComments(data.toString("utf8")))
    .join("\n");
  return since.find(([, pattern]) => pattern.test(text))?.[0] ?? 2020;
}

/** "ES2022.Array" is of 2022, and "DOM" of no year. */
function yearIn(name: string): number | undefined {
  const said = /^es(\d+|next)/i.exec(name)?.[1]?.toLowerCase();
  if (!said) return undefined;
  if (said === "next") return Number.POSITIVE_INFINITY;
  return Number(said) < 2000 ? 2009 + Number(said) : Number(said);
}

interface Written {
  extends?: string | string[];
  compilerOptions?: { lib?: string[]; target?: string };
  include?: string[];
  files?: string[];
  references?: { path: string }[];
}

/** tsconfig.json may have comments and a comma after the last entry. A path such as "src/**" begins no comment. */
function written(path: string): Written | undefined {
  const text = `"(?:\\\\.|[^"\\\\])*"`;
  const keep = (from: string, what: string) =>
    from.replace(new RegExp(`${text}|${what}`, "g"), (one) => (one.startsWith('"') ? one : ""));
  try {
    const plain = keep(readFileSync(path, "utf8"), "\\/\\*[\\s\\S]*?\\*\\/|\\/\\/[^\\n]*");
    return JSON.parse(keep(plain, ",(?=\\s*[}\\]])").trim()) as Written;
  } catch {
    return undefined;
  }
}

/** The file that is meant with a name in `extends` or in `references`. */
function named(from: string, name: string): string | undefined {
  const isPath = name.startsWith(".") || name.startsWith("/");
  const at = join(dirname(from), name);
  for (const one of ["", ".json", "/tsconfig.json"])
    try {
      const path = isPath ? `${at}${one}` : createRequire(from).resolve(`${name}${one}`);
      if (existsSync(path) && statSync(path).isFile()) return path;
    } catch {
      // The next one is tried.
    }
  return undefined;
}

/** What the type check knows with this file and those that it extends. Nothing when one of them cannot be read. */
function known(path: string, deep = 0): { lib?: string[]; target?: string } | undefined {
  const own = written(path);
  if (!own || deep > 9) return undefined;
  const { lib, target } = own.compilerOptions ?? {};
  let all: { lib?: string[]; target?: string } = {};
  if (!lib)
    for (const name of [own.extends ?? []].flat()) {
      const base = named(path, name);
      const more = base && known(base, deep + 1);
      if (!more) return undefined;
      all = { ...all, ...more };
    }
  return { ...all, ...(target && { target }), ...(lib && { lib }) };
}

/** Whether the type check with this file reads the folder. */
function reads(path: string, { include, files }: Written, folder: string): boolean {
  const [first] = relative(dirname(path), folder).split(/[\\/]/);
  return (include ?? files ?? ["**"]).some((one) => {
    const begin = one.replace(/^(\.\/)+/, "").split("/")[0] ?? "";
    return begin === "" || begin === "." || begin.includes("*") || begin === first;
  });
}

export interface TooOld {
  /** The file with the settings, from the root of the project. */
  file: string;
  /** What it says now, such as "ES2020". */
  has: string;
  needs: string;
  /** The line for its compilerOptions. */
  line: string;
  /** The file has such a line, and it is changed. Otherwise it is added. */
  isThere: boolean;
}

/** The settings of TypeScript that know less than the style needs. Nothing when they know it or cannot be read. */
export function tooOldFor(root: string, folder: string, files: Files): TooOld | undefined {
  const start = join(root, "tsconfig.json");
  const own = existsSync(start) ? written(start) : undefined;
  if (!own) return undefined;
  const all = [start, ...(own.references ?? []).map((one) => named(start, one.path))];
  const path = all.find((one) => {
    const said = one && written(one);
    return said && reads(one, said, join(root, folder));
  });
  const now = path && known(path);
  if (!path || !now) return undefined;
  const { lib, target } = now;
  const names = lib ? lib.filter((one) => yearIn(one)) : target ? [target] : [];
  // Without either of the two it depends on the version of TypeScript.
  if (!lib && names.length === 0) return undefined;
  const year = yearOf(files);
  if (names.some((one) => (yearIn(one) ?? 0) >= year)) return undefined;
  const needs = `ES${year}`;
  const others = lib ? lib.filter((one) => !yearIn(one)) : ["DOM", "DOM.Iterable"];
  return {
    file: relative(root, path).replaceAll("\\", "/"),
    has: names.at(-1)?.toUpperCase() ?? "no ES library",
    needs,
    line: `"lib": [${[needs, ...others].map((one) => `"${one}"`).join(", ")}]`,
    isThere: Boolean(written(path)?.compilerOptions?.lib),
  };
}
