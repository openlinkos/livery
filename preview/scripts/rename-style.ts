import { execFileSync } from "node:child_process";
import {
  existsSync,
  globSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { isName, nameOf, sortDependencies } from "./new-style.ts";

/**
 * Gives a style that nobody uses yet another name: its folder, its package, its layers, its classes, and the
 * three files outside of it that name it while it is made.
 *
 *   pnpm rename-style <name> <new name>
 */
const root = resolve(import.meta.dirname, "../..");

/**
 * The text of a file with the new name wherever the old one means the style: the package, the classes, the layers, the
 * title. The old name can also be the word for something in the style, such as a component or a number. That is why
 * code keeps the word where it stands alone.
 */
export function renamed(path: string, text: string, from: string, to: string): string {
  const all = text
    .replaceAll(new RegExp(`livery-style-${from}(?![\\w-])`, "g"), `livery-style-${to}`)
    .replaceAll(new RegExp(`(?<![\\w/-]|data-)${from}(?=-[a-z])`, "g"), to)
    .replaceAll(new RegExp(`(?<![\\w-])data-${from}(?=-[a-z])`, "g"), `data-${to}`)
    .replaceAll(new RegExp(`(\\bid"?: )"${from}"`, "g"), `$1"${to}"`);
  if (/\.tsx?$/.test(path))
    return all.replaceAll(`name: "${nameOf(from)}"`, `name: "${nameOf(to)}"`);
  const titled = all
    .replaceAll(new RegExp(`\\b${nameOf(from)}\\b`, "g"), nameOf(to))
    .replaceAll(`"prefix": "${from}-"`, `"prefix": "${to}-"`);
  return path.endsWith(".css")
    ? titled.replaceAll(new RegExp(`(?<![\\w/.-])${from}(?=\\.[a-z])`, "g"), to)
    : titled.replaceAll(new RegExp(`(?<=\\./|/src/)${from}(?=/)`, "g"), to);
}

/** The text of spec/difference.json, where a position can have the same word as the style. */
export const renamedPlaces = (text: string, from: string, to: string) =>
  text.replace(/"taken": \{[^}]*\}/g, (taken) => taken.replace(`"${from}": `, `"${to}": `));

/** Renames everything inside of the folder, and says at which places the old word is left. */
export function renameIn(folder: string, from: string, to: string): string[] {
  const left: string[] = [];
  for (const path of globSync("**/*", { cwd: folder, exclude: ["**/node_modules/**"] }).sort()) {
    const file = join(folder, path);
    if (!statSync(file).isFile() || !/\.(tsx?|css|json|md|html|svg)$/.test(path)) continue;
    const text = readFileSync(file, "utf8");
    const next = renamed(path, text, from, to);
    if (next !== text) writeFileSync(file, next);
    next.split("\n").forEach((line, at) => {
      if (new RegExp(`\\b${from}\\b`, "i").test(line)) left.push(`${path}:${at + 1}`);
    });
  }
  return left;
}

if (import.meta.main) {
  const [from = "", to = ""] = process.argv.slice(2).filter((one) => one !== "--");
  const path = (id: string) => `styles/${id}`;
  const stop = (words: string) => {
    console.error(words);
    process.exit(1);
  };
  if (!isName(from) || !isName(to))
    stop("Say both names: pnpm rename-style <name> <new name>, each one word in small letters.");
  if (!existsSync(join(root, path(from), "style.json")))
    stop(`There is no style in ${path(from)}.`);
  if (existsSync(join(root, path(to)))) stop(`${path(to)} exists already.`);
  const { version } = JSON.parse(readFileSync(join(root, path(from), "style.json"), "utf8")) as {
    version: string;
  };
  if (!version.startsWith("0."))
    stop(
      `${path(from)} has the version ${version}. Projects know a style by its name from 1.0.0 on.`,
    );

  rmSync(join(root, path(from), "node_modules"), { recursive: true, force: true });
  renameSync(join(root, path(from)), join(root, path(to)));
  const left = renameIn(join(root, path(to)), from, to).map((one) => `${path(to)}/${one}`);
  const rewrite = (file: string, change: (text: string) => string) =>
    writeFileSync(join(root, file), change(readFileSync(join(root, file), "utf8")));
  rewrite("preview/src/styles.ts", (text) => renamed("styles.ts", text, from, to));
  rewrite("preview/package.json", (text) =>
    sortDependencies(renamed("package.json", text, from, to)),
  );
  rewrite("spec/difference.json", (text) => renamedPlaces(text, from, to));
  execFileSync("pnpm", ["install"], { cwd: root, stdio: "inherit" });

  for (const file of [
    "README.md",
    ".github/workflows/ci.yml",
    ".github/ISSUE_TEMPLATE/bug_report.yml",
  ])
    if (new RegExp(`\\b${from}\\b`, "i").test(readFileSync(join(root, file), "utf8")))
      left.push(file);
  const chinese = `site/content/zh/${path(from)}`;
  if (existsSync(join(root, chinese))) left.push(chinese);
  console.log(`\n${path(from)} is ${path(to)} now.`);
  if (left.length > 0)
    console.log(
      `The old word is left at these places. Change it where it means the style:\n  ${left.join("\n  ")}`,
    );
}
