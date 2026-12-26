import { globSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { baselineFile, compareWithBaseline, writeBaseline } from "./baseline.ts";
import { checkCode, type Finding, fixCode } from "./check.ts";
import type { Given, Run } from "./commands.ts";
import { above, fromRoot, readSettings, type Settings } from "./project.ts";
import { count, exitCode, Stop } from "./result.ts";
import { summaryOf, writeSummary } from "./summary.ts";

/** Where nobody writes pages. */
const skipped = new Set(["node_modules", "dist", ".git", ".livery"]);
/** More than this is not read one by one. */
const readable = 100;

/** Every `.tsx` and `.jsx` in the folders, and the files that are named. */
export function filesIn(folder: string, paths: readonly string[]): readonly string[] {
  return paths.flatMap((path) => {
    const found = statSync(resolve(folder, path), { throwIfNoEntry: false });
    if (!found) throw new Stop(`there is no "${path}"`, exitCode.usage);
    if (found.isFile()) return [path];
    const inside = globSync("**/*.{tsx,jsx}", {
      cwd: resolve(folder, path),
      exclude: (name) => skipped.has(name),
    });
    return inside.map((file) => join(path, file)).sort();
  });
}

/** Whether a file is one of the project's own components, by the folders in `livery.json`. */
export const isOwn = (root: string, { own }: Settings, file: string) => {
  const name = fromRoot(root, file);
  return own.some((folder) => `${name}/`.startsWith(`${folder.replace(/\/*$/, "")}/`));
};

/**
 * What stands in the files, for a person: where, and what to do. What to do is said once. The others
 * of the same kind have what was found on their line instead.
 */
export function writeFindings(findings: readonly Finding[]): string {
  const said = new Set<string>();
  return findings
    .map(({ file, line, column, rule, message, what, fix }) => {
      const place = `${file}:${line}:${column} ${rule}`;
      const certain = fix ? " (--fix does it)" : "";
      if (said.has(message)) return `${place} ${what}${certain}\n`;
      said.add(message);
      return `${place}${certain}\n  ${message}\n`;
    })
    .join("");
}

export const run: Run = ({ words, options, folder }: Given) => {
  const root = above(folder, "package.json") ?? folder;
  const settings = readSettings(root);
  const paths =
    words.length > 0 ? words : settings.check.map((path) => fromRoot(folder, join(root, path)));
  if (paths.length === 0) throw new Stop("name the files or folders to check", exitCode.usage);
  const files = filesIn(folder, paths);
  const nameOf = (file: string) => fromRoot(root, resolve(folder, file));
  const read = (file: string) => readFileSync(resolve(folder, file), "utf8");
  const optionsFor = (file: string) => ({ own: isOwn(root, settings, resolve(folder, file)) });

  let fixed = 0;
  if (options.fix) {
    for (const file of files) {
      const before = read(file);
      const after = fixCode(before, file, optionsFor(file));
      if (after === before) continue;
      const left = checkCode(after, file, optionsFor(file));
      fixed += checkCode(before, file, optionsFor(file)).length - left.length;
      writeFileSync(resolve(folder, file), after);
    }
  }
  const all = files.flatMap((file) => checkCode(read(file), file, optionsFor(file)));
  if (options["write-baseline"]) {
    writeBaseline(root, all, { read, nameOf });
    const output = `${count(all.length, "problem")} in ${count(files.length, "file")}, kept in ${baselineFile}\n`;
    return { code: exitCode.ok, output, data: { files: files.length, kept: all.length } };
  }
  const compared = options.baseline
    ? compareWithBaseline(root, all, files, { read, nameOf })
    : undefined;
  const findings = compared?.fresh ?? all;

  const nothingCertain = "Nothing can be replaced without a doubt.\n";
  const done = options.fix
    ? fixed > 0
      ? `${count(fixed, "problem")} replaced\n`
      : nothingCertain
    : "";
  const before = compared
    ? `${count(compared.known, "known problem")}${
        compared.gone > 0
          ? `, ${compared.gone} fewer than in ${baselineFile}. livery check --write-baseline keeps that`
          : ""
      }\n`
    : "";
  const summary =
    options.summary || findings.length > readable ? summaryOf(findings, root, nameOf) : undefined;
  const data = {
    files: files.length,
    problems: findings.length,
    ...(options.fix && { fixed }),
    ...(compared && { known: compared.known, gone: compared.gone }),
    ...(options.summary ? { summary } : { findings }),
  };
  if (findings.length === 0) {
    const nothing = `${count(files.length, "file")}, nothing ${compared ? "new " : ""}found\n`;
    return { code: exitCode.ok, output: done + nothing + before, data };
  }
  const long = findings.length > readable && !options.all;
  const listed =
    summary && (options.summary || long)
      ? `${writeSummary(summary)}\nlivery check <file> lists what is in one, and --all lists everything.\n`
      : writeFindings(findings);
  const which = compared ? "new problem" : "problem";
  const sum = `${count(findings.length, which)} in ${count(files.length, "file")}\n`;
  return { code: exitCode.found, output: `${listed}\n${done}${sum}${before}`, data };
};
