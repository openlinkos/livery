import { existsSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { pictures } from "./harness/pictures.ts";
import { type Begun, noteOf, prepare, tasks } from "./harness/prepare.ts";
import { keep } from "./harness/runs.ts";
import { score } from "./harness/score.ts";
import { writeTables } from "./harness/table.ts";
import { git, readJson } from "./harness/tools.ts";

const help = `Prepares a trial, and scores what an agent made of it. README.md says how a trial goes.

  node trials/run.ts prepare <task> <folder> --style <style>
      Puts the application into a new folder with one commit and prints the sentence for the agent
      --from <folder>      Begins with this project, such as the result of an earlier run
      --site <address>     The site that the sentence names. Without it: https://livery.openlinkos.com

  node trials/run.ts score <folder>
      Measures the result in copies and writes it to trials/runs. It takes about ten minutes
      --model <name>       The model of the agent
      --minutes <number>   How long it took
      --calls <number>     How many calls of tools
      --report <file>      What the agent wrote at its end. The differences that it names are counted
      --named <id>         A difference that the report names in other words. Can be given more than once
      --note <text>        What a reader of the numbers has to know
      --as <id>            Writes over this run
      --work <folder>      Where the copies and the reports go
      --task, --style, --start, --sentence, --on, --original
                           For a run that prepare did not begin: its task, the style that was asked for, the
                           commit at the start, the sentence, the day, and the folder of the style as it was copied

  node trials/run.ts table
      Writes the tables in trials/runs/README.md and trials/loans.md from the runs

  node trials/run.ts pictures <folder>... --as <name>
      Puts pages of these projects beside each other, for trials/pictures`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    style: { type: "string" },
    from: { type: "string" },
    site: { type: "string", default: "https://livery.openlinkos.com" },
    model: { type: "string" },
    minutes: { type: "string" },
    calls: { type: "string" },
    report: { type: "string" },
    named: { type: "string", multiple: true },
    note: { type: "string" },
    as: { type: "string" },
    work: { type: "string", default: join(tmpdir(), "livery-trials") },
    task: { type: "string" },
    start: { type: "string" },
    sentence: { type: "string" },
    on: { type: "string" },
    original: { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});
const [command, ...rest] = positionals;

/** How the run began: from the note of `prepare`, or from what was given by hand. */
function begunOf(folder: string): Begun {
  if (existsSync(noteOf(folder))) return readJson<Begun>(noteOf(folder));
  const { task = "", style, start, on, sentence } = values;
  if (!tasks.tasks[task] || !style || !start || !on || !sentence)
    throw new Error(
      `There is no ${noteOf(folder)}. Name --task, --style, --start, --on and --sentence.`,
    );
  return {
    task,
    style,
    on,
    sentence,
    application: tasks.application,
    start: git(folder, "rev-parse", start).trim(),
  };
}
const number = (words?: string) => (words ? Number(words) : undefined);

switch (values.help ? undefined : command) {
  case "prepare": {
    const [task = "", folder = ""] = rest;
    if (!folder) throw new Error("Name a task and a folder: prepare <task> <folder>");
    const { style, from, site } = values;
    const { sentence } = await prepare(task, folder, { style, from, site });
    console.log(`${folder} is ready. Start an agent in it and say only this:\n\n${sentence}`);
    break;
  }
  case "score": {
    const [folder = ""] = rest;
    if (!existsSync(join(folder, ".git"))) throw new Error("Name the folder of the project.");
    const { model, minutes, calls, report, named, note, original, work } = values;
    const run = await score(folder, {
      begun: begunOf(folder),
      model,
      minutes: number(minutes),
      calls: number(calls),
      report: report && readFileSync(report, "utf8"),
      named,
      note,
      original: original && resolve(original),
      work,
      say: (words) => console.error(words),
    });
    const kept = keep(run, values.as);
    console.log(JSON.stringify(kept, null, 2));
    break;
  }
  case "table":
    writeTables();
    break;
  case "pictures": {
    if (!values.as || rest.length === 0) throw new Error("Name the projects and --as <name>.");
    console.log((await pictures(rest, values.as)).join("\n"));
    break;
  }
  default:
    console.log(help);
    if (command && !values.help) process.exitCode = 2;
}
