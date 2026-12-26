// Keeps the Chinese for the documents together with them, see plugins/translations.ts.
//
//   node scripts/translations.ts list <file>    writes what has no Chinese yet, numbered
//   node scripts/translations.ts take <list> <file>
//                                               reads the same numbers with the Chinese, looks whether
//                                               code and links are still in it, and keeps it
//   node scripts/translations.ts tidy           throws away what no document says any more
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { folder, inEnglish, ownOf, unitsOf } from "../plugins/translations.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const documents = globSync("docs/{components,spec}/*.md", { cwd: root })
  .filter((file) => !inEnglish.includes(file))
  .sort();
/** Each piece of text, and the documents that say it. */
const said = new Map<string, Set<string>>();
for (const file of documents) {
  for (const unit of unitsOf(readFileSync(join(root, file), "utf8"))) {
    said.set(unit, (said.get(unit) ?? new Set()).add(file));
  }
}
const nameOf = (file: string) => file.replace(/^docs\/|\.md$/g, "");
const shared = ownOf("shared");
const known = new Map([
  ...documents.flatMap((file) => Object.entries(ownOf(nameOf(file)))),
  ...Object.entries(shared),
]);
/** What a document says otherwise than the others: “Space” is a key, and in the roles it is a distance. */
const apart = documents.flatMap((file) =>
  Object.entries(ownOf(nameOf(file))).flatMap(([unit, chinese]) =>
    unit in shared && shared[unit] !== chinese && said.get(unit)?.has(file)
      ? [[nameOf(file), unit, chinese] as const]
      : [],
  ),
);
/** The lines of a list, by their numbers. */
const numbered = (file: string) =>
  new Map(
    readFileSync(file, "utf8")
      .split("\n")
      .flatMap((line) => {
        const [, number, text] = /^(\d+)\| (.+)$/.exec(line) ?? [];
        return number && text ? [[number, text.trim()] as const] : [];
      }),
  );

/** What has to be the same in both languages. */
const fixed = (text: string) =>
  [...text.matchAll(/`[^`]*`|\]\([^)]*\)/g)].map(([part]) => part).sort();

function keep(): void {
  rmSync(folder, { recursive: true, force: true });
  const files = new Map<string, Record<string, string>>();
  for (const [unit, by] of said) {
    const chinese = known.get(unit);
    if (chinese === undefined) continue;
    const [only = ""] = by;
    const name = by.size > 1 ? "shared" : nameOf(only);
    files.set(name, { ...files.get(name), [unit]: chinese });
  }
  for (const [name, unit, chinese] of apart) {
    files.set(name, { ...files.get(name), [unit]: chinese });
  }
  for (const [name, memory] of files) {
    const file = join(folder, `${name}.json`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(memory, null, 2)}\n`);
  }
}

const [task, file = "", answers = ""] = process.argv.slice(2);
const missing = [...said].filter(([unit]) => !known.has(unit));
switch (task) {
  case "list": {
    let last = "";
    const lines = missing.flatMap(([unit, [first = ""]], index) => {
      const head = first === last ? [] : ["", `== ${first}`];
      last = first;
      return [...head, `${index + 1}| ${unit.replaceAll("\n", " ")}`];
    });
    writeFileSync(file, `${lines.join("\n")}\n`);
    console.log(`${missing.length} without Chinese, of ${said.size}.`);
    break;
  }
  case "take": {
    const wrong: string[] = [];
    let taken = 0;
    const units = new Map([...said.keys()].map((unit) => [unit.replaceAll("\n", " "), unit]));
    const asked = numbered(file);
    for (const [number, chinese] of numbered(answers)) {
      const unit = units.get(asked.get(number) ?? "");
      if (!unit) continue;
      if (fixed(unit).join() !== fixed(chinese).join())
        wrong.push(`${number}: ${unit}\n   ${chinese}`);
      else {
        known.set(unit, chinese);
        taken++;
      }
    }
    keep();
    console.log(`Took ${taken}. ${wrong.length} have other code or links:\n${wrong.join("\n")}`);
    break;
  }
  case "tidy":
    keep();
    break;
  default:
    console.error("list <file>, take <list> <file> or tidy");
    process.exitCode = 2;
}
