import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { referenceOf } from "./bring.ts";
import { changedIn, changesText } from "./changes.ts";
import { type Count, checkStyle } from "./check.ts";
import { checkProject } from "./check-project.ts";
import { content } from "./content.ts";
import { readJson } from "./files.ts";
import { findText, guide } from "./guide.ts";
import {
  compare,
  countCalls,
  countHandlers,
  countPages,
  type Inventory,
  lostText,
  type PageToCount,
} from "./inventory.ts";
import { look, lookText } from "./look.ts";
import { lockOf, paths, readLock, self, sourceOf } from "./project.ts";
import { textOf } from "./report.ts";
import { rulesText } from "./rules.ts";
import { UserError } from "./say.ts";
import { newest, storeOf } from "./store.ts";
import { styleAt } from "./styles.ts";
import { use } from "./use.ts";

const help = `livery ${content.version}: brings a style into a project, and checks what was built with it.

  livery list                    The styles, with one line about each
  livery use <style>             Brings a style into this project and says what to do next. It is the same for a
                                 new project, for one that has an interface, and for one with another style
      --to <folder>              Where it goes. Without it: src/<style>
      --new, --existing          What the project is, when the command takes it for the other
  livery guide [<topic>]         How a recipe or a component is used, the rules, the values and more
  livery find "<what you need>"  The part of the style for it, in English or Chinese words
  livery check                   Opens every page and state of the application and measures it, and checks the source
      --url <address>            Where the application runs. Without it the command starts it itself
      --page <address>           Only this page, such as /orders. It can be given more than once
      --files                    Only the source, without a browser
      --most <number>            How many states are opened at most. Without it: 200
  livery look [<address>…]       Puts a page of the application beside the page of the same kind in the style, with
                                 the questions to answer. Without an address: one page of every kind
      --dark                     In dark instead of light
      --url <address>            Where the application runs
  livery changes                 What this project has changed in its copy of the style

For a change of the whole interface:

  livery inventory --out <file>  Counts links, fields, buttons, headings, texts and handlers, at 1440 and at 390
      --pages <file>             The pages to count: [{ "name", "url", "press": ["Add order"] }]
      --pictures <folder>        Takes a picture of each page at both widths, in light and in dark
      --source <folder>          Where the source is. Without it: src
  livery compare <before> <after>  What the first inventory has and the second has not, and where it is now

  --json prints what a program can read. A command ends with 0 when all is well, with 1 when it found something
  and with 2 when it could not do or see something.`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    to: { type: "string" },
    from: { type: "string" },
    new: { type: "boolean" },
    existing: { type: "boolean" },
    url: { type: "string" },
    page: { type: "string", multiple: true },
    files: { type: "boolean" },
    most: { type: "string" },
    dark: { type: "boolean" },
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
/** The texts say `livery`. In a project the command is called in another way, and an agent copies what it reads. */
const asCalled = (words: string) => words.replaceAll("`livery ", `\`${self} `);
/** Where the style of this project came from. What was fetched is kept in the project, and outside of one nowhere. */
function storeHere() {
  const origin = readLock(root)?.origin;
  return storeOf(
    values.from ?? (origin === content.origin ? undefined : origin),
    existsSync(join(root, paths.lock)) ? join(root, paths.cache) : undefined,
  );
}

function reportStyle(counts: Count[]) {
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
  if (counts.some((one) => one.found.length > 0)) process.exitCode = 1;
}

async function takeInventory() {
  const lock = readLock(root);
  const pages = values.pages ? readJson<PageToCount[]>(resolve(values.pages)) : [];
  const folders = values.source ?? lock?.source ?? sourceOf(root);
  const without = lock ? [lock.path] : [];
  const inventory: Inventory = {
    ...(await countPages(pages, root, values.pictures && resolve(values.pictures))),
    handlers: countHandlers(root, folders, without),
    called: countCalls(root, folders, without),
  };
  const written = `${JSON.stringify(inventory, null, 2)}\n`;
  if (values.out) {
    mkdirSync(dirname(resolve(values.out)), { recursive: true });
    writeFileSync(resolve(values.out), written);
  }
  say(
    values.out
      ? `${Object.keys(inventory.pages).length} pages and ${inventory.handlers.length} handlers are in ${values.out}.`
      : written,
    inventory,
  );
  const more = (words: string, all: string[]) =>
    all.length > 0 && console.error(`${words}\n${all.map((one) => `  ${one}`).join("\n")}`);
  more("Not reached, and counted only as far as they came:", inventory.failed);
  more(
    'See in a picture whether this was meant, or write { "press": "Name", "number": 2 }:',
    inventory.questions,
  );
  more("Look at these places in the window:", inventory.faults);
  if (inventory.failed.length > 0) process.exitCode = 1;
}

async function run() {
  if (values.version) return console.log(content.version);
  switch (values.help ? undefined : command) {
    case "list": {
      const { styles } = await storeHere().index();
      return say(
        Object.entries(styles)
          .map(([id, all]) => `${id}  ${newest(all)?.version}  ${newest(all)?.summary}`)
          .join("\n"),
        styles,
      );
    }
    case "use": {
      if (!rest[0])
        throw new UserError("Name a style: livery use <style>. livery list shows them.");
      const as = values.new ? "new" : values.existing ? "existing" : undefined;
      return console.log(await use(root, rest[0], storeHere(), { to: values.to, as }));
    }
    case "guide": {
      if (rest[0] === "checks") return console.log(asCalled(rulesText()));
      return console.log(asCalled(await guide(root, lockOf(root), storeHere(), rest[0], rest[1])));
    }
    case "find": {
      if (!rest[0]) throw new UserError('Say what you need: livery find "success message".');
      return console.log(findText(root, lockOf(root), rest.join(" ")));
    }
    case "check": {
      const folder = resolve(rest[0] ?? ".");
      if (existsSync(join(folder, "style.json"))) return reportStyle(checkStyle(folder));
      const report = await checkProject(folder, lockOf(folder), {
        url: values.url,
        only: values.page,
        files: values.files,
        most: values.most ? Number(values.most) : undefined,
      });
      say(asCalled(textOf(report)), report);
      process.exitCode = report.code;
      return;
    }
    case "look": {
      const lock = lockOf(root);
      const reference = await referenceOf(root, lock, storeHere());
      const { url, dark } = values;
      const looked = await look(root, lock, { which: rest, url, dark, reference });
      say(asCalled(lookText(looked, styleAt(join(root, lock.path)).manifest.name)), looked);
      if (looked.pages.length === 0 || looked.notLooked.length > 0) process.exitCode = 2;
      return;
    }
    case "changes": {
      const lock = lockOf(root);
      if (values.json) return say("", changedIn(root, lock));
      return console.log(await changesText(root, lock, storeHere()));
    }
    case "inventory":
      return takeInventory();
    case "compare": {
      const [before, after] = rest.map((one) => readJson<Inventory>(resolve(one)));
      if (!before || !after)
        throw new UserError("Name two inventories: livery compare <before> <after>.");
      const lost = compare(before, after);
      say(lostText(lost), lost);
      if (lost.length > 0) process.exitCode = 1;
      return;
    }
    default:
      console.log(help);
      if (command && !values.help) process.exitCode = 2;
  }
}

run().catch((error: Error) => {
  console.error(error instanceof UserError ? error.message : (error.stack ?? error.message));
  process.exitCode = 2;
});
