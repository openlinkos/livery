import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { add, changes, type ProjectRecord, recordFile } from "./add.ts";
import { type Count, checkProject, checkStyle } from "./check.ts";
import { readJson } from "./files.ts";
import {
  compare,
  countCalls,
  countHandlers,
  countPages,
  type Inventory,
  type PageToCount,
} from "./inventory.ts";
import { documents, officialStyles } from "./styles.ts";

const help = `livery: brings a style into a project and counts what a change of style left behind.

  livery list                       The official styles, with one line about each
  livery read [<document>]          A document of the specification: use, replace, checks and others
  livery add <style> [--to <dir>]   Copies a style into this project and writes livery.json
  livery changes                    What this project has changed in its copy of the style
  livery check [<dir>]              In a project: what is left of the old style, and values that are not from the
                                    new one. In the folder of a style: whether it holds what the specification asks for
  livery inventory --out <file>     Counts links, fields, buttons, headings, texts and handlers, at 1440 and at 390
      --pages <pages.json>          The pages to count: [{ "name", "url", "press": ["Add order"] }]. A step in
                                    "press" is the name of a button, a tab, a line of a menu, a box, a select or
                                    a link, { "press": "Name", "number": 2 } when several have that name,
                                    { "fill": "Name of a field", "with": "Text" } or { "key": "Escape" }.
                                    "only": 390 is for a state that exists at one width
                                    It also names words that are cut off or lie on others, and buttons on
                                    buttons, at 1280 and 768 too
      --pictures <dir>              Takes a picture of each page at both widths, in light and in dark
      --source <dir>                Where the source is. Default: src
  livery compare <before> <after>   What the first inventory has and the second has not, and where it is now

  add --json for output that a program reads. A check that finds something ends with 1.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    to: { type: "string" },
    out: { type: "string" },
    pages: { type: "string" },
    pictures: { type: "string" },
    source: { type: "string", multiple: true },
    json: { type: "boolean" },
    help: { type: "boolean", short: "h" },
    version: { type: "boolean" },
  },
});
const [command, ...rest] = positionals;
const root = process.cwd();
const say = (words: string, data?: unknown) =>
  console.log(values.json && data !== undefined ? JSON.stringify(data, null, 2) : words);

function report(counts: Count[]) {
  const sum = counts.reduce((all, one) => all + one.found.length, 0);
  say(
    counts
      .flatMap(({ what, found }) => [
        `${String(found.length).padStart(5)}  ${what}`,
        ...found.slice(0, 40).map((one) => `         ${one.path}:${one.line}  ${one.words}`),
        ...(found.length > 40 ? [`         and ${found.length - 40} more`] : []),
      ])
      .join("\n"),
    counts,
  );
  if (sum > 0) process.exitCode = 1;
}

async function run() {
  if (values.version)
    return console.log(
      readJson<{ version: string }>(new URL("../package.json", import.meta.url).pathname).version,
    );
  switch (values.help ? undefined : command) {
    case "list": {
      const styles = officialStyles().map((one) => one.manifest);
      return say(
        styles.map((one) => `${one.id}  ${one.version}  ${one.summary}`).join("\n"),
        styles,
      );
    }
    case "read": {
      const all = documents();
      if (!rest[0]) return say(Object.keys(all).join("\n"), Object.keys(all));
      const path = all[rest[0]];
      if (!path)
        throw new Error(
          `There is no document "${rest[0]}". There are: ${Object.keys(all).join(", ")}.`,
        );
      return console.log(readFileSync(path, "utf8"));
    }
    case "add": {
      if (!rest[0]) throw new Error("Name a style: livery add <style>. livery list shows them.");
      return console.log(add(rest[0], values.to, root));
    }
    case "changes": {
      if (!existsSync(join(root, recordFile))) throw new Error(`${recordFile} is not in ${root}.`);
      const { said, files } = changes(root);
      return say(said, files);
    }
    case "check": {
      const folder = resolve(rest[0] ?? ".");
      if (existsSync(join(folder, "style.json"))) return report(checkStyle(folder));
      if (existsSync(join(folder, recordFile))) return report(checkProject(folder));
      throw new Error(`Neither ${recordFile} nor style.json is in ${folder}.`);
    }
    case "inventory": {
      const record = existsSync(join(root, recordFile))
        ? readJson<ProjectRecord>(join(root, recordFile))
        : undefined;
      const pages = values.pages ? readJson<PageToCount[]>(resolve(values.pages)) : [];
      const folders = values.source ?? record?.source ?? ["src"];
      const without = record ? [record.path] : [];
      const inventory: Inventory = {
        ...(await countPages(pages, root, values.pictures && resolve(values.pictures))),
        handlers: countHandlers(root, folders, without),
        called: countCalls(root, folders, without),
      };
      const written = `${JSON.stringify(inventory, null, 2)}\n`;
      if (values.out) writeFileSync(resolve(values.out), written);
      say(
        values.out
          ? `${Object.keys(inventory.pages).length} pages and ${inventory.handlers.length} handlers are in ${values.out}.`
          : written,
        inventory,
      );
      if (inventory.failed.length > 0) {
        console.error(
          `Not reached, and counted only as far as they came:\n${inventory.failed.map((one) => `  ${one}`).join("\n")}`,
        );
        process.exitCode = 1;
      }
      if (inventory.questions.length > 0)
        console.error(
          `See in a picture whether this was meant, or write { "press": "Name", "number": 2 }:\n${inventory.questions.map((one) => `  ${one}`).join("\n")}`,
        );
      if (inventory.faults.length > 0)
        console.error(
          `Look at these places in the window:\n${inventory.faults.map((one) => `  ${one}`).join("\n")}`,
        );
      return;
    }
    case "compare": {
      const [before, after] = rest.map(
        (one) => JSON.parse(readFileSync(resolve(one), "utf8")) as Inventory,
      );
      if (!before || !after)
        throw new Error("Name two inventories: livery compare <before> <after>.");
      const lost = compare(before, after);
      const few = (names: string[]) =>
        `${names.slice(0, 3).join("; ")}${names.length > 3 ? ` and ${names.length - 3} more` : ""}`;
      const kinds = [...new Set(lost.map((one) => one.kind))];
      const moved = lost.filter((one) => one.now.length > 0).length;
      const words = lost.filter((one) => one.words.length > 0).length;
      say(
        lost.length === 0
          ? "Nothing is lost."
          : [
              ...kinds.flatMap((kind) => {
                const names = lost.filter((one) => one.kind === kind);
                return [
                  `${kind}: ${names.length}`,
                  ...names.flatMap(({ name, on, now, words }) => [
                    `  ${name}`,
                    ...(on.length > 0 ? [`      was on: ${few(on)}`] : []),
                    ...(now.length > 0 ? [`      is on: ${few(now)}`] : []),
                    ...(words.length > 0 ? [`      only its words are on: ${few(words)}`] : []),
                  ]),
                ];
              }),
              "",
              `${lost.length} are not where they were. ${moved} of them are on another page now, of ${words} only the words are there, and ${lost.length - moved - words} are nowhere.`,
            ].join("\n"),
        lost,
      );
      if (lost.length > 0) process.exitCode = 1;
      return;
    }
    default:
      console.log(help);
      if (command && !values.help) process.exitCode = 2;
  }
}

run().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 2;
});
