// What was found before a move began. With it, a check fails only on what has come since.
import { createHash } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Finding } from "./check.ts";
import { readJson } from "./project.ts";
import { exitCode, Stop } from "./result.ts";

export const baselineFile = "livery-baseline.json";

/** File, then rule, then a mark for each finding. */
type Marks = Readonly<Record<string, Readonly<Record<string, string>>>>;

/**
 * Marks a finding by its line without the space around it, so that it stays the same when something
 * is added above. Four letters are enough to tell the findings of one rule in one file apart.
 */
const markOf = (line: string, { what }: Finding) =>
  createHash("sha256").update(`${what}\n${line.trim()}`).digest("base64url").slice(0, 4);

/** Where the files are that a finding names by the path that a person has typed. */
export interface Files {
  readonly read: (file: string) => string;
  /** The path from the root of the project, which is the same wherever the command is called. */
  readonly nameOf: (file: string) => string;
}

/** Findings with their marks. */
function* marked(findings: readonly Finding[], { read, nameOf }: Files) {
  const lines = new Map<string, readonly string[]>();
  for (const finding of findings) {
    const { file, line } = finding;
    const text = lines.get(file) ?? read(file).split("\n");
    lines.set(file, text);
    yield { finding, name: nameOf(file), mark: markOf(text[line - 1] ?? "", finding) };
  }
}

export function writeBaseline(root: string, findings: readonly Finding[], where: Files): void {
  const files: Record<string, Record<string, string>> = {};
  for (const { finding, name, mark } of marked(findings, where)) {
    const rules = files[name] ?? {};
    files[name] = rules;
    rules[finding.rule] = `${rules[finding.rule] ?? ""} ${mark}`.trim();
  }
  const about =
    "What livery check found before. `livery check --baseline` fails on nothing in here.";
  const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(join(root, baselineFile), `${JSON.stringify({ about, files: sorted }, null, 2)}\n`);
}

export interface Compared {
  /** Those that have come since. */
  readonly fresh: readonly Finding[];
  readonly known: number;
  /** How many are in the baseline, in the files that were checked, and are not there any more. */
  readonly gone: number;
}

/**
 * Tells what is new. As many of one rule in one file as there were are never new, also when their
 * lines were edited: a check that fails on a corrected word is soon switched off. When there are
 * more, the marks say which.
 */
export function compareWithBaseline(
  root: string,
  findings: readonly Finding[],
  files: readonly string[],
  where: Files,
): Compared {
  const path = join(root, baselineFile);
  if (!existsSync(path)) {
    const how = "`livery check --write-baseline` writes it";
    throw new Stop(`there is no ${baselineFile}. ${how}`, exitCode.usage);
  }
  const before = (readJson(path) as { readonly files: Marks }).files;
  const groups = new Map<string, { finding: Finding; mark: string }[]>();
  for (const { finding, name, mark } of marked(findings, where)) {
    const key = `${name}\n${finding.rule}`;
    groups.set(key, [...(groups.get(key) ?? []), { finding, mark }]);
  }
  const fresh: Finding[] = [];
  for (const [key, group] of groups) {
    const [name = "", rule = ""] = key.split("\n");
    const marks = before[name]?.[rule]?.split(" ") ?? [];
    const more = group.length - marks.length;
    if (more <= 0) continue;
    const strange = group.filter(({ mark }) => {
      const at = marks.indexOf(mark);
      if (at >= 0) marks.splice(at, 1);
      return at < 0;
    });
    // Those that look like others were moved or copied, and the later ones are the copies.
    fresh.push(...strange.slice(-more).map(({ finding }) => finding));
  }
  const checked = new Set(files.map(where.nameOf));
  const there = Object.entries(before)
    .filter(([name]) => checked.has(name) || !existsSync(join(root, name)))
    .flatMap(([, rules]) => Object.values(rules).flatMap((marks) => marks.split(" "))).length;
  const known = findings.length - fresh.length;
  const order = new Map(findings.map((finding, at) => [finding, at]));
  fresh.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0));
  return { fresh, known, gone: Math.max(0, there - known) };
}
