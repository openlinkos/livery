import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Count, checkStyle } from "./check.ts";
import { checkProject } from "./check-project.ts";
import { content } from "./content.ts";
import { findText, guide } from "./guide.ts";
import { lockOf, paths, readLock } from "./project.ts";
import { textOf } from "./report.ts";
import { rulesText } from "./rules.ts";
import { UserError } from "./say.ts";
import { newest, storeOf } from "./store.ts";
import { use } from "./use.ts";

const help = `livery ${content.version}: brings a style into a project, and checks what was built with it.

  livery list                    The styles, with one line about each
  livery use <style>             Brings a style into this project and says what to do next. It is the same for a
                                 new project and for one that has an interface
      --to <folder>              Where it goes. Without it: src/<style>
      --new, --existing          What the project is, when the command takes it for the other
  livery guide [<topic>]         How a recipe or a component is used, the rules, the values and more
  livery find "<what you need>"  The part of the style for it, in English or Chinese words
  livery check                   Opens every page and state of the application and measures it, and checks the source
      --url <address>            Where the application runs. Without it the command starts it itself
      --page <address>           Only this page, such as /orders. It can be given more than once
      --files                    Only the source, without a browser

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
    json: { type: "boolean" },
    help: { type: "boolean", short: "h" },
    version: { type: "boolean" },
  },
});
const [command, ...rest] = positionals;
const root = process.cwd();
const say = (words: string, data?: unknown) =>
  console.log(values.json && data !== undefined ? JSON.stringify(data, null, 2) : words);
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
      if (!rest[0]) throw new UserError("Name a style: livery use <style>. livery list shows them.");
      const as = values.new ? "new" : values.existing ? "existing" : undefined;
      return console.log(await use(root, rest[0], storeHere(), { to: values.to, as }));
    }
    case "guide": {
      if (rest[0] === "checks") return console.log(rulesText());
      return console.log(await guide(root, lockOf(root), storeHere(), rest[0], rest[1]));
    }
    case "find": {
      if (!rest[0])
        throw new UserError('Say what you need: livery find "success message".');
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
      say(textOf(report), report);
      process.exitCode = report.code;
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
