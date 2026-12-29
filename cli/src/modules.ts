import { dirname, join } from "node:path/posix";
import { withoutComments } from "./files.ts";

/**
 * What a file of the source gives to others and takes from them, as far as it can be read from its text. It answers
 * one question: when a file has changed, does it give away another value than before, and who takes that value? What a
 * function does need not be read, because the browser says where it ran.
 */

interface Statement {
  text: string;
  /** Names that it declares in the file. */
  names: string[];
  /** Whether it is a function, a class or a component: something of which the browser counts whether it ran. */
  isWork: boolean;
  words: Set<string>;
}

interface Taken {
  from: string;
  /** The name there. Nothing stands for all of them. */
  name?: string;
  /** The name here. When there is none, the path itself is looked for. */
  local?: string;
}

export interface Module {
  statements: Statement[];
  takes: Taken[];
  /** Names for others, with the name in the file. */
  gives: Map<string, string>;
  /** What is given on from another file. Without a name it is everything. */
  passes: { from: string; name?: string; as?: string }[];
}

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

/** Whether a value is a function or a component. */
function isFunction(value: string): boolean {
  const text = value.trimStart();
  if (/^(async\s+)?(function\b|class\b|[\w$]+\s*=>)/.test(text)) return true;
  if (/^((React\.)?(memo|forwardRef|lazy))\b/.test(text)) return true;
  const opens = /^(async\s*)?[(<]/.exec(text);
  if (!opens) return false;
  let end = closing(text, opens[0].length - 1);
  if (text[opens[0].length - 1] === "<") end = closing(text, text.indexOf("(", end));
  return /^\s*(=>|:)/.test(text.slice(end + 1));
}

/** The names in "{ a, b as c, type D }", as they are there and as they are called afterwards. */
const pairsIn = (words: string) =>
  words
    .split(",")
    .map((one) => one.trim())
    .filter((one) => one && !one.startsWith("type "))
    .map((one) => {
      const [name = "", as] = one.split(/\s+as\s+/);
      return { name: name.trim(), as: (as ?? name).trim() };
    });

const known = new Map<string, Module>();

/** Reads a file. A statement begins in the first column, as every formatter writes it. */
export function moduleOf(source: string): Module {
  const before = known.get(source);
  if (before) return before;
  const module: Module = { statements: [], takes: [], gives: new Map(), passes: [] };
  known.set(source, module);
  const text = withoutComments(source);
  for (const part of text.split(/\n(?=[^\s)}\]>|&?:.,;+*/<=-])/)) {
    const one = part.trim();
    if (!one || /^(export\s+)?(type\s+[\w$]|interface\b|declare\b)|^import\s+type\b/.test(one))
      continue;
    const taken = /^import\s+([\s\S]*?)\s*from\s*["']([^"']+)["']/.exec(one);
    if (taken) {
      const [, words = "", from = ""] = taken;
      const [, all] = /\*\s+as\s+([\w$]+)/.exec(words) ?? [];
      if (all) module.takes.push({ from, local: all });
      const [, first] = /^([\w$]+)/.exec(words) ?? [];
      if (first) module.takes.push({ from, name: "default", local: first });
      for (const { name, as } of pairsIn(/\{([^}]*)\}/.exec(words)?.[1] ?? ""))
        module.takes.push({ from, name, local: as });
      continue;
    }
    const passed = /^export\s+(\*|\{[^}]*\})\s*(?:as\s+([\w$]+)\s*)?from\s*["']([^"']+)["']/.exec(
      one,
    );
    if (passed) {
      const [, words = "", as, from = ""] = passed;
      if (words === "*") module.passes.push({ from, ...(as && { as }) });
      else module.passes.push(...pairsIn(words.slice(1, -1)).map((it) => ({ from, ...it })));
      continue;
    }
    const list = /^export\s+\{([^}]*)\}/.exec(one);
    if (list) {
      for (const { name, as } of pairsIn(list[1] ?? "")) module.gives.set(as, name);
      continue;
    }
    const [, main] = /^export\s+default\s+([\w$]+);?$/.exec(one) ?? [];
    if (main) {
      module.gives.set("default", main);
      continue;
    }
    const [head = ""] = /^(export\s+)?(default\s+)?/.exec(one) ?? [];
    const rest = one.slice(head.length);
    const isDefault = /default/.test(head);
    const work = /^(?:async\s+)?(?:abstract\s+)?(?:function\s*\*?|class)\s*([\w$]*)/.exec(rest);
    const value = /^(?:const\s+enum|enum|namespace|const|let|var)\s+([\w$]+|[[{][^=]*[\]}])/.exec(
      rest,
    );
    // The type before a value can have a "=>" of its own.
    const equals = /(?<![=!<>])=(?![=>])/.exec(rest);
    const names: string[] = work
      ? [work[1] || "default"]
      : value
        ? [...((value[1] ?? "").match(/[\w$]+/g) ?? [])]
        : isDefault
          ? ["default"]
          : [];
    const own = /^([\w$]+)\.[\w$.]+\s*=(?!=)/.exec(rest)?.[1];
    const owner = own && module.statements.find((it) => it.names.includes(own));
    if (owner && !head) {
      // "Tabs.List = List" belongs to what it adds something to.
      owner.text += `\n${one}`;
      for (const word of one.match(/[\w$]+/g) ?? []) owner.words.add(word);
      // A page can use this without anything of the function having run there.
      if (!/^[\w$]+\.displayName\b/.test(rest)) owner.isWork = false;
      continue;
    }
    const isWork =
      (work !== null && !/^\s*static\b/m.test(rest)) ||
      (isDefault ? isFunction(rest) : equals !== null && isFunction(rest.slice(equals.index + 1)));
    // One "const" can stand before several names.
    if (value && !isWork)
      names.push(...[...rest.matchAll(/,\s*([\w$]+)\s*=(?![=>])/g)].map((it) => it[1] ?? ""));
    module.statements.push({ text: one, names, isWork, words: new Set(one.match(/[\w$]+/g)) });
    if (head) for (const name of names) module.gives.set(isDefault ? "default" : name, name);
  }
  // Such as a page that is only loaded when somebody opens it, or a worker.
  for (const [, from = ""] of text.matchAll(
    /(?:\bimport\s*\(\s*|\bimport\s+|\bURL\(\s*)["'`]([^"'`]+)["'`]/g,
  ))
    module.takes.push({ from });
  return module;
}

/** All that one statement is made of in its file, and what it takes from others. */
function partsOf(module: Module, start: Statement) {
  const all = new Set([start]);
  for (const one of all)
    for (const other of module.statements)
      if (other.names.some((name) => one.words.has(name))) all.add(other);
  const taken = module.takes.filter((it) =>
    [...all].some((one) => (it.local ? one.words.has(it.local) : one.text.includes(it.from))),
  );
  return { all: module.statements.filter((one) => all.has(one)), taken };
}

const textOf = ({ all, taken }: ReturnType<typeof partsOf>) =>
  JSON.stringify([all.map((one) => one.text), taken]);

/** What is done when the file is loaded, such as putting the application into the page. */
const actsOf = (module: Module) =>
  module.statements.filter(
    (one) => one.names.length === 0 && !one.isWork && !/^["'][^"']*["'];?$/.test(one.text),
  );

/** The names for others behind which a value stands, and no function. */
const valuesOf = (module: Module) =>
  [...module.gives].flatMap(([name, own]) => {
    const statement = module.statements.find((one) => one.names.includes(own));
    return statement?.isWork ? [] : [{ name, own, statement }];
  });

/** Whether something is left of a file when it runs. One that only says of what kind something is leaves nothing. */
export const isEmpty = ({ statements, passes }: Module) => statements.length + passes.length === 0;

/** What a file does when it is loaded, as one text. */
export const doneIn = (module: Module) =>
  actsOf(module)
    .map((one) => textOf(partsOf(module, one)))
    .join("\n");

/** Which values the one gives away that the other has not or has otherwise. */
export function changedValues(before: Module, now: Module): string[] {
  const textsOf = (module: Module) =>
    new Map(
      valuesOf(module).map(({ name, own, statement }) => [
        name,
        statement
          ? textOf(partsOf(module, statement))
          : JSON.stringify(module.takes.filter((one) => one.local === own)),
      ]),
    );
  const [old, own] = [textsOf(before), textsOf(now)];
  const passed = (module: Module) => new Set(module.passes.map((one) => JSON.stringify(one)));
  const [was, is] = [passed(before), passed(now)];
  const isOther = [...was, ...is].some((one) => !was.has(one) || !is.has(one));
  return [
    ...[...new Set([...old.keys(), ...own.keys()])].filter((one) => old.get(one) !== own.get(one)),
    // Behind a name that is given on another thing can stand now.
    ...(isOther ? [...before.passes, ...now.passes].map((one) => one.as ?? one.name ?? "*") : []),
  ];
}

/** Whether a file means another one by the name that it gives as the place. */
export function isAt(path: string, place: string, other: string): boolean {
  const plain = (one: string) => one.replace(/\.\w+$/, "").replace(/\/index$/, "");
  const [clean = ""] = place.split("?");
  if (clean.startsWith(".")) {
    const at = join(dirname(path), clean);
    return at === other || at === plain(other) || plain(at) === plain(other);
  }
  // Such as "@/ui/list" for src/ui/list.tsx. Which folder a sign stands for is up to the project.
  return plain(clean).split("/").at(-1) === plain(other).split("/").at(-1);
}

/** Whether a place is written with a sign that the project has given a meaning, and not as a package. */
export const isSigned = (place: string) => /^([#~$]|@\/)/.test(place) && !/\.\w+$/.test(place);

export interface Taking {
  /** What the file gives away that is made with it. */
  values: string[];
  /** Whether it does something with it when it is loaded. */
  isActing: boolean;
  /** Whether it takes one of the names. When it does not, it still takes something from there. */
  isTaking: boolean;
}

/** What a file makes of some names of another one. Nothing when it takes none of that file. "*" stands for all names. */
export function takingOf(
  path: string,
  module: Module,
  other: string,
  names: string[],
): Taking | undefined {
  const takes = module.takes.filter((one) => isAt(path, one.from, other));
  const passes = module.passes.filter((one) => isAt(path, one.from, other));
  if (takes.length + passes.length === 0) return undefined;
  const isMeant = (name: string | undefined) =>
    !name || names.includes("*") || names.includes(name);
  const own = takes.filter((one) => isMeant(one.name));
  const isOf = (statement: Statement) =>
    partsOf(module, statement).taken.some((one) => own.includes(one));
  const given = passes.filter((one) => isMeant(one.name));
  return {
    values: [
      ...valuesOf(module)
        .filter(({ own: name, statement }) =>
          statement ? isOf(statement) : own.some((one) => one.local === name),
        )
        .map((one) => one.name),
      ...given.flatMap((one) => one.as ?? one.name ?? names),
    ],
    isActing: own.length > 0 && actsOf(module).some(isOf),
    isTaking: own.length + given.length > 0,
  };
}
