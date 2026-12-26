// Reading and changing code by the place where something stands, so that nothing else is touched.
import {
  type Argument,
  type ImportDeclaration,
  type JSXAttributeItem,
  type JSXElement,
  type JSXOpeningElement,
  type Program,
  parseSync,
} from "oxc-parser";

export const ourPackage = "@openlinkos/livery";

/** `text` takes the place of what stands from `start` to `end`. */
export interface Edit {
  readonly start: number;
  readonly end: number;
  readonly text: string;
}

/** What two people would do at the same place is done once. */
export function edited(code: string, edits: readonly Edit[]): string {
  let result = code;
  let before = Number.POSITIVE_INFINITY;
  const sorted = [...edits].sort((a, b) => b.start - a.start || b.end - a.end);
  for (const { start, end, text } of sorted) {
    if (end > before) continue;
    result = result.slice(0, start) + text + result.slice(end);
    before = start;
  }
  return result;
}

/** Turns an offset into a line and a column, both counted from 1. */
export function placesIn(code: string): (offset: number) => { line: number; column: number } {
  const starts = [0];
  for (let at = code.indexOf("\n"); at >= 0; at = code.indexOf("\n", at + 1)) starts.push(at + 1);
  return (offset) => {
    let [low, high] = [0, starts.length - 1];
    while (low < high) {
      const middle = Math.ceil((low + high) / 2);
      if ((starts[middle] ?? 0) <= offset) low = middle;
      else high = middle - 1;
    }
    return { line: low + 1, column: offset - (starts[low] ?? 0) + 1 };
  };
}

export const parse = (file: string, code: string) => parseSync(file, code);

export const importsIn = (program: Program): readonly ImportDeclaration[] =>
  program.body.filter((node) => node.type === "ImportDeclaration");

/** Every name of the file that stands for something of Livery: how it is called here, and there. */
export function ourNames(program: Program): ReadonlyMap<string, string> {
  const names = new Map<string, string>();
  for (const { source, specifiers } of importsIn(program)) {
    if (source.value !== ourPackage) continue;
    for (const one of specifiers) {
      if (one.type !== "ImportSpecifier") continue;
      const { imported } = one;
      names.set(one.local.name, imported.type === "Identifier" ? imported.name : imported.value);
    }
  }
  return names;
}

export const nameOf = ({ name }: JSXOpeningElement): string | undefined =>
  name.type === "JSXIdentifier" ? name.name : undefined;

export const attributeOf = (attributes: readonly JSXAttributeItem[], wanted: string) =>
  attributes.find(
    (node) =>
      node.type === "JSXAttribute" &&
      node.name.type === "JSXIdentifier" &&
      node.name.name === wanted,
  ) as Extract<JSXAttributeItem, { type: "JSXAttribute" }> | undefined;

/** The text of an attribute that is written out: `type="submit"` or `type={"submit"}`. */
export function wordOf(node: ReturnType<typeof attributeOf>): string | undefined {
  const value =
    node?.value?.type === "JSXExpressionContainer" ? node.value.expression : node?.value;
  return value?.type === "Literal" && typeof value.value === "string" ? value.value : undefined;
}

/** The first argument of `createRoot(…).render(…)`, or the second one of `hydrateRoot(…, …)`. */
export const isElement = (node: Argument | undefined): node is JSXElement =>
  node?.type === "JSXElement";

/**
 * Quotation marks and semicolons as the file has them, so that what is added looks like the rest.
 * Only imports get other quotation marks: in JSX most people write double ones either way.
 */
export function handwritingOf(code: string): (text: string) => string {
  const lines = code.match(/^import .*$/gm) ?? [];
  const single = lines.filter((line) => line.includes("'")).length > lines.length / 2;
  const open = lines.length > 0 && lines.every((line) => !line.trimEnd().endsWith(";"));
  return (text) => {
    const quoted = single
      ? text.replace(/^import .*$/gm, (line) => line.replaceAll('"', "'"))
      : text;
    return open ? quoted.replace(/;$/gm, "") : quoted;
  };
}

/** Brings names of a module into a file: into the import that is there, or into one of its own. */
export function importing(
  program: Program,
  code: string,
  names: readonly string[],
  source = ourPackage,
): readonly Edit[] {
  const imports = importsIn(program);
  const here = imports.find(
    ({ source: { value }, importKind, specifiers }) =>
      value === source && importKind !== "type" && specifiers.at(-1)?.type === "ImportSpecifier",
  );
  const there = new Set(
    imports
      .filter(({ source: { value } }) => value === source)
      .flatMap(({ specifiers }) => specifiers.map(({ local }) => local.name)),
  );
  const missing = [...new Set(names)].filter((name) => !there.has(name)).sort();
  if (missing.length === 0) return [];
  const last = here?.specifiers.at(-1);
  if (last) return [{ start: last.end, end: last.end, text: `, ${missing.join(", ")}` }];
  const line = handwritingOf(code)(`import { ${missing.join(", ")} } from "${source}";`);
  const after = imports.at(-1) ?? directiveIn(program);
  return after
    ? [{ start: after.end, end: after.end, text: `\n${line}` }]
    : [{ start: 0, end: 0, text: `${line}\n` }];
}

/** `"use client"` stays the first thing in the file. */
const directiveIn = ({ body: [first] }: Program) =>
  first?.type === "ExpressionStatement" && "directive" in first && first.directive
    ? first
    : undefined;
