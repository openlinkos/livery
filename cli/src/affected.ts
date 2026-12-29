import { escaped } from "./files.ts";
import {
  changedValues,
  doneIn,
  isAt,
  isEmpty,
  isSigned,
  type Module,
  moduleOf,
  takingOf,
} from "./modules.ts";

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

const once = <Value>(make: () => Value) => {
  let made: { value: Value } | undefined;
  return () => {
    made ??= { value: make() };
    return made.value;
  };
};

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
  const isLoaded = new Set(loaded);
  const read = (path: string) =>
    [before[path], now[path]].flatMap((one) =>
      one !== undefined && isScript.test(path) ? [moduleOf(one)] : [],
    );
  /** Whether somebody takes a file by a name that belongs to none of them. It can be any of them. */
  const isUnclear = once(() =>
    paths.some((path) =>
      read(path).some(({ takes, passes }) =>
        [...takes, ...passes].some(
          ({ from }) => isSigned(from) && !paths.some((one) => isAt(path, from, one)),
        ),
      ),
    ),
  );
  /** Adds where these names of a file have an effect, through all who take them. It says whether that can be told. */
  const follow = (path: string, names: string[], found: Set<string>, seen: Set<string>) => {
    const key = `${path} ${names.join()}`;
    if (names.length === 0 || seen.has(key)) return true;
    seen.add(key);
    if (isUnclear()) return false;
    let isTaken = false;
    for (const one of paths.filter((it) => it !== path))
      for (const module of read(one)) {
        const taking = takingOf(one, module, path, names);
        isTaken ||= taking !== undefined;
        if (!taking?.isTaking) continue;
        for (const shape of shapes) if (ran[shape]?.includes(one)) found.add(shape);
        if (taking.isActing || !follow(one, taking.values, found, seen)) return false;
      }
    // Somebody can take it by a name that says nothing of its place.
    return isTaken || !(isLoaded.has(path) || seen.size === 1);
  };
  /** Whether no other file says its name, and none takes whatever stands in a folder. */
  const isAlone = (path: string) => {
    const name =
      path
        .replace(/(\/index)?\.\w+$/, "")
        .split("/")
        .at(-1) ?? "";
    const isNamed = new RegExp(`${escaped(name)}(\\.\\w+)?["'\`?]|\\bglob\\b|require\\.context`);
    return !paths.some(
      (one) =>
        one !== path && [before[one], now[one]].some((it) => it !== undefined && isNamed.test(it)),
    );
  };
  /** Where a file has an effect. Nothing when nobody can tell. */
  const placesOf = (path: string): Set<string> | undefined => {
    const found = new Set(shapes.filter((one) => ran[one]?.includes(path)));
    const [old, own] = [before[path] ?? "", now[path] ?? ""].map(moduleOf) as [Module, Module];
    let names = ["*"];
    if (isScript.test(path)) {
      if (isEmpty(old) && isEmpty(own)) return found;
      // What it does when it is loaded is done on every page.
      if (isLoaded.has(path) && doneIn(old) !== doneIn(own)) return undefined;
      // Of a file that no page has loaded the browser has not counted the functions either.
      if (isLoaded.has(path)) names = changedValues(old, own);
      // A part of a style that nobody has use for.
      else if (before[path] !== undefined && isAlone(path)) return found;
    }
    return follow(path, names, found, new Set()) ? found : undefined;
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
