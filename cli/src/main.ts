import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { isAnswer } from "./answers.ts";
import { referenceOf } from "./bring.ts";
import { changedIn, changesText } from "./changes.ts";
import { type Count, checkStyle } from "./check.ts";
import { checkProject } from "./check-project.ts";
import { compared } from "./compared.ts";
import { content } from "./content.ts";
import { everything } from "./explore.ts";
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
import { newerText } from "./newer.ts";
import { lockOf, paths, readLock, self, sourceOf } from "./project.ts";
import { record } from "./record.ts";
import { textOf } from "./report.ts";
import { rulesText } from "./rules.ts";
import { UserError } from "./say.ts";
import { newest, storeOf } from "./store.ts";
import { styleAt } from "./styles.ts";
import { switchTo } from "./switch.ts";
import { byNewest, update } from "./update.ts";
import { use } from "./use.ts";
import { unrecorded } from "./which.ts";

const help = `livery ${content.version}: brings a style into a project, and checks what was built with it.

  livery list                    The styles, with one line about each
  livery use <style>             Brings a style into this project and says what to do next. It is the same for a
                                 new project, for one that has an interface, and for one with another style
      --to <folder>              Where it goes. Without it: src/<style>
      --new, --existing          What the project is, when the command takes it for the other
  livery guide [<topic>]         How a recipe or a component is used, the rules, the values and more
  livery find "<what you need>"  The part of the style for it, in English or Chinese words
  livery check [<address>…]      Opens every page and state of the application and measures it, and checks the source.
                                 After a change it opens only the pages again on which a changed file has an effect,
                                 and says so
      --url <address>            Where the application runs. Without it the command starts it itself
      <address>…                 Only these pages with their states, such as /orders. --page <address> does the same
      --again                    Opens all pages again. Do this once at the end, when nothing is found any more
      --files                    Only the source, without a browser
      --most <number>            How many states are opened at most, or all of them with --most all. Without it: as
                                 many as in the check before, and 200 in the first one
  livery look [<address>…]       Puts a page of the application beside the page of the same kind in the style, with
                                 the questions to answer. Without an address: one page of every kind, and all of them
                                 in the dark as well
      --dark                     In dark instead of light
      --url <address>            Where the application runs
  livery changes                 What this project has changed in its copy of the style
  livery update [<version>]      Takes the newest command and a newer version of the style over, and keeps what the
                                 project has changed in its copy. Where both have changed the same lines, the new file
                                 is put beside the old one
      --base <place>             The style as it was copied, when the command cannot find it: a commit of this
                                 project, a folder or an archive
      --with <place>             The new version from a folder or an archive, and not from the site

For another style in a project that has an interface:

  livery switch <style>          Says what this project does with its interface that the style cannot do. When there
                                 is nothing of that kind, it copies the style in and says what to do next
      --plan                     Only says it, and changes nothing
      --agreed                   Copies the style in. The person has agreed to what will be gone
      --files                    From the source alone, without a browser
      --url <address>            Where the application runs

  livery record                  Writes down what the interface does, before it is changed: where its links lead, its
                                 fields, what its forms send, the flows in .livery/record/flows.json, and which page
                                 shows which data. It drafts the flows when there are none, and locks the record.
                                 Called once more, it only tries the flows that were added and puts them into it
      --again                    Makes the record anew
      --begun                    Makes it although pages are drawn with the new style already
      --most <number>            How many states are opened at most. Without it: 3000
      --url <address>            Where the application runs
  livery compare [<address>…]    Compares the interface as it is now with the record, and asks about what is not there.
                                 After a change it opens only the pages again on which a changed file has an effect,
                                 and says so
      <address>…                 Only these pages with their states, such as /orders, whatever has changed
      --found <id> --why <text>  The answer to one of these: the address of the page where it is now, and what you saw
                                 there. The id of a group answers for everything in it
      --drop <id> --why <text>   Or: it is left out, and why. The next change of style reads it
      --undo <id>                Takes an answer back, so that it is open again. To correct one, answer once more.
                                 An answer ends with 2 only when it was not taken, and with 1 while something is left
      --again                    Opens all pages again. Do this once at the end, when nothing is open any more
      --most <number>            How many states are opened at most. Without it: 3000
      --url <address>            Where the application runs. A version that was built is several times faster than a
                                 server for development: vite build --sourcemap --minify false

  No command changes the data of an application that it opens. What it kept from the server is at the end of its
  report. \`livery guide states\` says how to let a request through that only reads.

  check, look, changes, switch, record and compare say first when there is a newer command or a newer version of the
  style. For this they fetch one small file from the site, and send nothing about the project. --no-update-check, or
  LIVERY_NO_UPDATE_CHECK=1, turns it off.

  --json prints what a program can read. A command ends with 0 when all is well, with 1 when it found something
  and with 2 when it could not do or see something.`;

/** The help about one command, with what holds for every one. Nothing for a command that is not in it. */
function helpOf(command: string): string | undefined {
  const blocks = help.split(/\n(?= {2}livery )|\n\n/);
  const own = blocks.find((one) => one.split(" ")[3] === command);
  return own && [own, blocks.at(-1), "  Every command: livery --help"].join("\n\n");
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    to: { type: "string" },
    from: { type: "string" },
    new: { type: "boolean" },
    existing: { type: "boolean" },
    plan: { type: "boolean" },
    agreed: { type: "boolean" },
    again: { type: "boolean" },
    begun: { type: "boolean" },
    drop: { type: "string", multiple: true },
    found: { type: "string", multiple: true },
    undo: { type: "string", multiple: true },
    why: { type: "string" },
    base: { type: "string" },
    with: { type: "string" },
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
    "no-update-check": { type: "boolean" },
    help: { type: "boolean", short: "h" },
    version: { type: "boolean" },
  },
});
const [command, ...rest] = positionals;
const root = process.cwd();
const say = (words: string, data?: unknown) =>
  console.log(values.json && data !== undefined ? JSON.stringify(data, null, 2) : words);
/** How many states are opened: a number, or all of them. */
function mostOf(said: string | undefined): number | undefined {
  if (said === undefined) return undefined;
  if (said === "all") return everything;
  if (/^[1-9]\d*$/.test(said)) return Number(said);
  throw new UserError(`--most takes a number or "all", and not "${said}".`);
}
/** The texts say `livery`. In a project the command is called in another way, and an agent copies what it reads. */
const asCalled = (words: string) => words.replaceAll("`livery ", `\`${self} `);
/** Where the style of this project came from. What was fetched is kept in the project, and outside of one nowhere. */
function storeHere(root = process.cwd()) {
  const origin = readLock(root)?.origin;
  return storeOf(
    values.from ?? (origin === content.origin ? undefined : origin),
    existsSync(join(root, paths.lock)) ? join(root, paths.cache) : undefined,
  );
}

let isUnanswered = false;
/** Says beside the report what is newer on the site. A command that gets no answer does its work without a word of it. */
async function tellNewer(folder = root) {
  if (values["no-update-check"] || process.env.LIVERY_NO_UPDATE_CHECK) return;
  try {
    const words = await newerText(folder, storeHere(folder));
    if (words) console.error(`${words}\n`);
  } catch {
    isUnanswered = true;
  }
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
    case "switch": {
      if (!rest[0])
        throw new UserError("Name the new style: livery switch <style>. livery list shows them.");
      await tellNewer();
      const { words, plan, code } = await switchTo(root, rest[0], storeHere(), {
        plan: values.plan,
        agreed: values.agreed,
        to: values.to,
        url: values.url,
        files: values.files,
        most: mostOf(values.most),
      });
      say(words, plan);
      process.exitCode = code;
      return;
    }
    case "guide": {
      if (rest[0] === "checks") return console.log(asCalled(rulesText()));
      const words = asCalled(await guide(root, lockOf(root), storeHere(), rest[0], rest[1]));
      // Whoever asks how a recipe is used is about to change a page.
      const first = rest[0] === "states" ? undefined : unrecorded(root);
      return console.log(first ? `${first}\n\n${words}` : words);
    }
    case "find": {
      if (!rest[0]) throw new UserError('Say what you need: livery find "success message".');
      return console.log(findText(root, lockOf(root), rest.join(" ")));
    }
    case "check": {
      // An address begins with a slash as a folder does, and there is no such folder.
      const isAddress = (one: string) => one.startsWith("/") && !existsSync(one);
      const folder = resolve(rest.find((one) => !isAddress(one)) ?? ".");
      const named = [...(values.page ?? []), ...rest.filter(isAddress)];
      if (existsSync(join(folder, "style.json"))) return reportStyle(checkStyle(folder));
      await tellNewer(folder);
      const report = await checkProject(folder, lockOf(folder), {
        url: values.url,
        only: named.length > 0 ? named : undefined,
        again: values.again,
        files: values.files,
        most: mostOf(values.most),
      });
      say(asCalled(textOf(report)), report);
      process.exitCode = report.code;
      return;
    }
    case "look": {
      const lock = lockOf(root);
      await tellNewer();
      const reference = await referenceOf(root, lock, storeHere());
      const { url, dark } = values;
      const looked = await look(root, lock, { which: rest, url, dark, reference });
      say(asCalled(lookText(looked, styleAt(join(root, lock.path)).manifest.name, rest)), looked);
      if (looked.pages.length === 0 || looked.notLooked.length > 0) process.exitCode = 2;
      return;
    }
    case "changes": {
      const lock = lockOf(root);
      await tellNewer();
      if (values.json) return say("", changedIn(root, lock));
      return console.log(await changesText(root, lock, storeHere()));
    }
    case "update": {
      const store = storeHere();
      // Whoever brings the new version along may have no way to the site.
      const ended = values.with ? undefined : await byNewest(root, store, process.argv.slice(2));
      if (ended !== undefined) {
        process.exitCode = ended;
        return;
      }
      const { words, code, data } = await update(root, store, {
        version: rest[0],
        base: values.base,
        with: values.with,
      });
      say(words, data);
      process.exitCode = code;
      return;
    }
    case "inventory":
      // It counts names only. It is still here for whoever wrote it into a script, and the help does not name it.
      console.error(
        `This counts names, and says nothing about what is lost. For a change of style: ${self} record before it, ${self} compare after it.`,
      );
      return takeInventory();
    case "record": {
      await tellNewer();
      const { words, code, data } = await record(root, {
        url: values.url,
        again: values.again,
        begun: values.begun,
        most: mostOf(values.most),
      });
      say(words, data);
      process.exitCode = code;
      return;
    }
    case "compare": {
      const only = rest.filter((one) => one.startsWith("/") && !existsSync(one));
      if (rest.length === only.length) {
        const wishes = {
          url: values.url,
          again: values.again,
          most: mostOf(values.most),
          drop: values.drop,
          found: values.found,
          undo: values.undo,
          why: values.why,
          only,
        };
        // An answer is quick, and there are many of them.
        if (!isAnswer(wishes)) await tellNewer();
        const { words, code, data } = await compared(root, wishes);
        say(words, data);
        process.exitCode = code;
        return;
      }
      const [before, after] = rest.map((one) => readJson<Inventory>(resolve(one)));
      if (!before || !after)
        throw new UserError("Name two inventories: livery compare <before> <after>.");
      const lost = compare(before, after);
      say(lostText(lost), lost);
      if (lost.length > 0) process.exitCode = 1;
      return;
    }
    default:
      console.log((command && values.help && helpOf(command)) || help);
      if (command && !values.help) process.exitCode = 2;
  }
}

run()
  .catch((error: Error) => {
    console.error(error instanceof UserError ? error.message : (error.stack ?? error.message));
    process.exitCode = 2;
  })
  .finally(() => {
    // The system can go on looking for the name of the site for many seconds, and Node would wait for it.
    if (isUnanswered)
      process.stdout.write("", () => process.stderr.write("", () => process.exit()));
  });
