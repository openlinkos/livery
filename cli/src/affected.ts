import { dirname, join } from "node:path/posix";
import { withoutComments } from "./files.ts";

/**
 * On which pages a change of the source can be noticed. A page is looked at again when something ran there of a file
 * that is another one now. What ran is known from the browser, which counts it for every page that is opened.
 */

/** What an earlier look at the pages has seen, by the kind of page. */
export interface Seen {
  /** The files of the source that a page has loaded as they are. */
  loaded: string[];
  /** Files of which a function ran there. */
  ran: Record<string, string[]>;
  classes: Record<string, string[]>;
  /** Kinds of pages of which this is not known in full. They count with every change. */
  unsure: string[];
  /** Why nobody sees which file runs on which page, as when the server sends files that were built. */
  blind?: string;
}

export interface Affected {
  /** The kinds of pages on which one of the changed files can be noticed. */
  shapes: string[];
  /** The changed files that matter, each with these pages. */
  files: { path: string; shapes: string[] }[];
  /** Why every page has to be looked at. */
  all?: string;
}

const isTest = /(^|\/)(tests?|__tests__|e2e|stories|cypress)\/|\.(test|spec|stories|d)\.\w+$/;
const isSheet = /\.(css|scss|less)$/;
const isScript = /\.[cm]?[jt]sx?$/;

/** Where a bracket closes that opens at `from`. */
function closing(text: string, from: number): number {
  let depth = 0;
  for (let at = from; at < text.length; at++) {
    const one = text[at] ?? "";
    // A text can hold any bracket.
    if (`"'\``.includes(one)) {
      const end = new RegExp(`(?<!\\\\)${one}`, "g");
      end.lastIndex = at + 1;
      at = end.exec(text)?.index ?? text.length;
    } else if ("([{<".includes(one)) depth++;
    else if (")]}>".includes(one) && text[at - 1] !== "=" && --depth === 0) return at;
  }
  return text.length;
}

/** Whether this is a function or a component, so that the browser counts it when it is used. */
function isWork(value: string): boolean {
  const text = value.trimStart();
  if (/^(async\s+)?(function\b|class\b|[\w$]+\s*=>)/.test(text)) return true;
  if (/^((React\.)?(memo|forwardRef|lazy))\b/.test(text)) return true;
  const opens = /^(async\s*)?[(<]/.exec(text);
  if (!opens) return false;
  let end = closing(text, opens[0].length - 1);
  if (text[opens[0].length - 1] === "<") end = closing(text, text.indexOf("(", end));
  return /^\s*(=>|:)/.test(text.slice(end + 1));
}

/** What a name is made of: what stands behind its "=", or nothing when it is a function or is not there. */
function writtenAs(text: string, name: string): string | undefined {
  const at = new RegExp(`^(?:export\\s+)?(?:const|let|var)\\s+${name}\\b`, "m").exec(text);
  if (!at) return undefined;
  const rest = text.slice(at.index + at[0].length);
  // The type before it can have a "=>" of its own.
  const equals = /(?<![=!<>])=(?![=>])/.exec(rest);
  return equals ? rest.slice(equals.index + 1) : "";
}

/**
 * Whether a file gives something away that is no function: a list, a table, the class of a style. Nobody sees where
 * that is used, so the files that take it count as well.
 */
export function givesValues(source: string): boolean {
  const text = withoutComments(source);
  if (/^export\s+(\*|\{[^}]*\}\s*from\b|enum\b|const\s+enum\b)/m.test(text)) return true;
  if (/^export\s+(?:const|let|var)\s+[[{]/m.test(text)) return true;
  const names = [
    ...[...text.matchAll(/^export\s+(?:const|let|var)\s+([\w$]+)/gm)].map((one) => one[1] ?? ""),
    ...[...text.matchAll(/^export\s+\{([^}]*)\}/gm)].flatMap((one) =>
      (one[1] ?? "").split(",").map((it) => it.trim().split(/\s+as\s+/)[0] ?? ""),
    ),
  ].filter((one) => one && !one.startsWith("type "));
  const given = /^export\s+default\s+([\s\S]*)/m.exec(text)?.[1] ?? "";
  const own = /^([\w$]+)\s*;?\s*$/m.exec(given.split("\n")[0] ?? "")?.[1];
  if (own) names.push(own);
  else if (given && !/^(abstract\s+)?class\b/.test(given) && !isWork(given)) return true;
  return names.some((one) => {
    const value = writtenAs(text, one);
    return value !== undefined && !isWork(value);
  });
}

/** Whether a file does something when it is loaded, such as putting the application into the page. */
const isActing = (source: string) =>
  /^(?!(?:function|if|for|while|switch|return|import|class|async)\b)[\w$][\w$.]*\s*\(/m.test(
    withoutComments(source),
  );

/** Whether nothing is left of a file when it runs, because it only says of what kind something is. */
const isOfTypes = (source: string) =>
  !/^\s*(export\s+)?(default|const|let|var|function|class|abstract|enum|async|\*|\{)|^import\s+["']/m.test(
    withoutComments(source),
  ) && !isActing(source);

/** Whether a file takes something from another one, by the name that it gives as the place. */
function takes(path: string, text: string, other: string): boolean {
  const plain = (one: string) => one.replace(/\.\w+$/, "").replace(/\/index$/, "");
  const wanted = [other, plain(other)];
  const name = plain(other).split("/").at(-1);
  return [...text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)].some(([, from = ""]) => {
    const [place = ""] = from.split("?");
    if (place.startsWith(".")) {
      const at = join(dirname(path), place);
      return wanted.includes(at) || wanted.includes(plain(at));
    }
    // Such as "@/ui/list" for src/ui/list.tsx. Which folder a sign stands for is up to the project.
    return place.includes("/") && plain(place).split("/").at(-1) === name;
  });
}

/** Every rule of a sheet with all that stands around it, in order. */
function rulesOf(css: string): string[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, " ");
  const rules: string[] = [];
  const around: string[] = [];
  let from = 0;
  const add = (words: string) => {
    const clean = words
      .replace(/\s+/g, " ")
      .replace(/\s*([{};:,>])\s*/g, "$1")
      .trim();
    if (clean) rules.push(`${around.join("{")}{${clean}`);
  };
  for (const { 0: one, index } of text.matchAll(/["'][^"'\n]*["']|[{};]/g)) {
    if (one.length > 1) continue;
    const words = text.slice(from, index);
    from = index + 1;
    if (one === "{")
      around.push(
        words
          .replace(/\s+/g, " ")
          .replace(/\s*([>+~,:()])\s*/g, "$1")
          .trim(),
      );
    else add(words);
    if (one === "}") around.pop();
  }
  return rules;
}

/**
 * The classes in the rules that one sheet has and the other has not. Nothing when that does not say where they hold,
 * as for a value or for an element without a class.
 */
export function changedClasses(before: string, now: string): string[] | undefined {
  const [old, own] = [rulesOf(before), rulesOf(now)];
  const without = (some: string[], others: string[]) => {
    const left = new Map<string, number>();
    for (const one of others) left.set(one, (left.get(one) ?? 0) + 1);
    return some.filter((one) => {
      const many = left.get(one) ?? 0;
      left.set(one, many - 1);
      return many <= 0;
    });
  };
  const [gone, fresh] = [without(old, own), without(own, old)];
  const rest = (some: string[], others: string[]) => {
    const left = [...others];
    return some.filter((one) => {
      const at = left.indexOf(one);
      if (at >= 0) left.splice(at, 1);
      return at < 0;
    });
  };
  if (rest(old, gone).join("\n") !== rest(own, fresh).join("\n")) return undefined;
  const classes = new Set<string>();
  for (const one of [...gone, ...fresh]) {
    // What stands around the last "{" is where it holds, and what follows is what it says.
    const around = one
      .slice(0, one.lastIndexOf("{"))
      .split("{")
      .filter((it) => !it.startsWith("@"))
      .map((it) => it.replace(/:not\([^)]*\)/g, ""));
    const classesIn = (it: string) =>
      [...it.matchAll(/\.(-?[A-Za-z_][\w-]*)/g)].map((name) => name[1] ?? "");
    // In ".list,ul" the second one holds without the class.
    const isBound = (it: string) =>
      it.split(/,(?![^(]*\))/).every((part) => classesIn(part).length > 0);
    if (!around.some(isBound)) return undefined;
    for (const name of around.flatMap(classesIn)) classes.add(name);
  }
  return [...classes].sort();
}

/** Where a change can be noticed. Both sources are given by their paths. */
export function affectedBy(
  before: Record<string, string>,
  now: Record<string, string | undefined>,
  { loaded, ran, classes, unsure, blind }: Seen,
): Affected {
  const shapes = [...new Set([...Object.keys(ran), ...unsure])].sort();
  const paths = [...new Set([...Object.keys(before), ...Object.keys(now)])].filter(
    (one) => !isTest.test(one),
  );
  const changed = paths.filter((one) => before[one] !== now[one]).sort();
  const everything = (all: string): Affected => ({
    shapes,
    files: changed.map((path) => ({ path, shapes })),
    all,
  });
  const textOf = (path: string) => `${before[path] ?? ""}\n${now[path] ?? ""}`;
  const isLoaded = new Set(loaded);
  /** Where something of a file has run, or of one that takes from it what does not run. Nothing when nobody can tell. */
  const placesOf = (path: string, seen = new Set<string>()): Set<string> | undefined => {
    const isFirst = seen.size === 0;
    if (seen.has(path)) return new Set();
    seen.add(path);
    const text = textOf(path);
    if (isScript.test(path) && isOfTypes(text)) return new Set();
    const found = new Set(shapes.filter((one) => ran[one]?.includes(path)));
    if (isLoaded.has(path) && isActing(text)) return undefined;
    if (isLoaded.has(path) && isScript.test(path) && !givesValues(text)) return found;
    const takers = paths.filter((one) => one !== path && takes(one, textOf(one), path));
    // One that nobody takes and that was not loaded has no work. When it is new, a framework can have use for it.
    if (takers.length === 0) return isFirst || isLoaded.has(path) ? undefined : found;
    for (const one of takers) {
      const more = placesOf(one, seen);
      if (!more) return undefined;
      for (const it of more) found.add(it);
    }
    return found;
  };
  const files: Affected["files"] = [];
  for (const path of changed) {
    let own: string[];
    if (isSheet.test(path) && !/\.module\.\w+$/.test(path)) {
      const names = path.endsWith(".css")
        ? changedClasses(before[path] ?? "", now[path] ?? "")
        : undefined;
      if (!names) return everything(`more than the rules of single classes has changed in ${path}`);
      own = shapes.filter((one) => names.some((it) => classes[one]?.includes(it)));
    } else {
      if (blind) return everything(blind);
      const places = placesOf(path);
      if (!places) return everything(`nobody can tell where ${path} has an effect`);
      own = [...places].sort();
    }
    files.push({ path, shapes: own });
  }
  const isAffected = (one: string) =>
    unsure.includes(one) || files.some((it) => it.shapes.includes(one));
  return { shapes: files.length > 0 ? shapes.filter(isAffected) : [], files };
}
