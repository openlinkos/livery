// How many findings of what kind are where, for whoever plans a move of a whole product.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Finding, Rule } from "./check.ts";
import { filesOf, fromRoot } from "./project.ts";
import { columns, count } from "./result.ts";

export interface Summary {
  readonly rules: Readonly<Partial<Record<Rule, number>>>;
  /** Elements with what to use for them, the most frequent first. */
  readonly elements: readonly {
    readonly what: string;
    readonly count: number;
    readonly use: readonly string[];
  }[];
  /** Files with findings. Those that most other files use come first, then those with the most. */
  readonly files: readonly {
    readonly file: string;
    readonly count: number;
    /** How many files of the project import it. */
    readonly usedBy: number;
    readonly rules: Readonly<Partial<Record<Rule, number>>>;
  }[];
  /** How many `--fix` would replace. */
  readonly fixable: number;
}

function tally<Key extends string>(keys: readonly Key[]): Partial<Record<Key, number>> {
  const found: Partial<Record<Key, number>> = {};
  for (const key of keys) found[key] = (found[key] ?? 0) + 1;
  const sorted = (Object.entries(found) as [Key, number][]).sort(([, a], [, b]) => b - a);
  return Object.fromEntries(sorted) as Partial<Record<Key, number>>;
}

function grouped(findings: readonly Finding[], keyOf: (finding: Finding) => string) {
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const group = groups.get(keyOf(finding));
    if (group) group.push(finding);
    else groups.set(keyOf(finding), [finding]);
  }
  return groups;
}

const code = /\.[cm]?[jt]sx?$/;
const ends = [
  "",
  ".tsx",
  ".ts",
  ".jsx",
  ".js",
  "/index.tsx",
  "/index.ts",
  "/index.jsx",
  "/index.js",
];

/** `@/ui` for `src/ui`, from the settings of the compiler. */
function aliasesOf(root: string): readonly (readonly [from: string, to: string])[] {
  return ["tsconfig.json", "tsconfig.app.json", "jsconfig.json"].flatMap((name) => {
    const file = join(root, name);
    if (!existsSync(file)) return [];
    // These files may have comments, so they are not read as JSON.
    const text = readFileSync(file, "utf8");
    const base = /"baseUrl"\s*:\s*"([^"]+)"/.exec(text)?.[1] ?? ".";
    return [...text.matchAll(/"([^"*]+)\*"\s*:\s*\[\s*"([^"*]+)\*"/g)].map(
      ([, from = "", to = ""]) => [from, join(root, base, to)] as const,
    );
  });
}

/** How many files of the project import each file. */
export function usesIn(root: string): ReadonlyMap<string, number> {
  const files = filesOf(root, code);
  const known = new Set(files);
  const aliases = aliasesOf(root);
  const uses = new Map<string, number>();
  for (const file of files) {
    const text = readFileSync(join(root, file), "utf8");
    const found = new Set<string>();
    for (const [, from = ""] of text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const alias = aliases.find(([start]) => from.startsWith(start));
      const path = alias
        ? join(alias[1], from.slice(alias[0].length))
        : from.startsWith(".") && join(root, dirname(file), from);
      if (!path) continue;
      const plain = fromRoot(root, path);
      const target = [plain, plain.replace(/\.jsx?$/, "")]
        .flatMap((start) => ends.map((end) => start + end))
        .find((one) => known.has(one));
      if (target) found.add(target);
    }
    for (const target of found) uses.set(target, (uses.get(target) ?? 0) + 1);
  }
  return uses;
}

export function summaryOf(
  findings: readonly Finding[],
  root: string,
  nameOf: (file: string) => string,
): Summary {
  const uses = usesIn(root);
  const byFile = grouped(findings, ({ file }) => file);
  const elements = grouped(
    findings.filter(({ rule }) => rule === "use-component"),
    ({ what }) => what,
  );
  return {
    rules: tally(findings.map(({ rule }) => rule)),
    elements: [...elements]
      .map(([what, group]) => ({
        what,
        count: group.length,
        use: Object.keys(tally(group.flatMap(({ use = [] }) => use))),
      }))
      .sort((a, b) => b.count - a.count),
    files: [...byFile]
      .map(([file, group]) => ({
        file,
        count: group.length,
        usedBy: uses.get(nameOf(file)) ?? 0,
        rules: tally(group.map(({ rule }) => rule)),
      }))
      .sort((a, b) => b.usedBy - a.usedBy || b.count - a.count),
    fixable: findings.filter(({ fix }) => fix).length,
  };
}

/** How many files are listed. The rest is a number, and in what `--json` writes. */
const most = 25;

export function writeSummary({ rules, elements, files, fixable }: Summary): string {
  const rest = files.slice(most);
  const inRest = rest.reduce((sum, file) => sum + file.count, 0);
  return `By rule
${columns(Object.entries(rules).map(([rule, number]) => [number, rule]))}
${
  elements.length > 0
    ? `By element, with what to use
${columns(elements.map(({ what, count, use }) => [count, what, use.join(", ")]))}
`
    : ""
}By file, those first that other files use
${columns(
  files
    .slice(0, most)
    .map(({ file, count: number, usedBy }) => [
      number,
      file,
      usedBy > 1 ? `used by ${usedBy} files` : "",
    ]),
)}${rest.length > 0 ? `  and ${inRest.toLocaleString("en")} in ${count(rest.length, "other file")}\n` : ""}${
  fixable > 0
    ? `\n${count(fixable, "of them can", "of them can")} be replaced without a doubt: livery check --fix\n`
    : ""
}`;
}
