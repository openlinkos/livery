import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { readLock } from "../../cli/src/project.ts";
import { styleAt } from "../../cli/src/styles.ts";
import { commit, copyKept, git, install, readJson, repository, run, writeJson } from "./tools.ts";

export interface Task {
  what: string;
  /** What is said to the agent. `{page}` stands for the short page of the style. */
  sentence: string;
  begins: "without an interface" | "with its interface";
}
export interface Tasks {
  application: string;
  tasks: Record<string, Task>;
  /** The pages that the pictures of a run show. */
  pictures: string[];
}
export const tasks = readJson<Tasks>(join(repository, "trials/tasks.json"));

/** What is written down when a trial begins. It stands beside the project, where the agent does not see it. */
export interface Begun {
  task: string;
  sentence: string;
  /** The style that the interface has to have at the end. */
  style: string;
  application: string;
  /** The commit from which the agent starts. */
  start: string;
  on: string;
}
export const noteOf = (folder: string) => `${resolve(folder)}.trial.json`;

/** The name and the version of the style that a project has. */
export function styleOf(folder: string): { id: string; words: string; path: string } | undefined {
  const legacy = join(folder, "livery.json");
  const path =
    readLock(folder)?.path ??
    (existsSync(legacy) ? readJson<{ path: string }>(legacy).path : undefined);
  if (!path || !existsSync(join(folder, path, "style.json"))) return undefined;
  const { id, name, version } = styleAt(join(folder, path)).manifest;
  return { id, words: `${name} ${version}`, path };
}

const start = `import { createRoot } from "react-dom/client";

const root = document.getElementById("root");
if (!root) throw new Error("The page has no place for the application");
createRoot(root).render(<h1>Loans</h1>);
`;

/** Takes the interface out of Loans. The data, the logic, the store and their tests stay. */
async function withoutInterface(folder: string) {
  const style = styleOf(folder);
  const app = readdirSync(join(folder, "src/app")).filter((one) => one !== "store.ts");
  const gone = [
    ".livery",
    ".claude",
    ".agents",
    "tests/e2e",
    "playwright.config.ts",
    "src/components",
    "src/pages",
    ...app.map((one) => `src/app/${one}`),
    ...(style ? [style.path] : []),
  ];
  for (const path of gone) rmSync(join(folder, path), { recursive: true, force: true });
  writeFileSync(join(folder, "src/main.tsx"), start);

  const notes = join(folder, "AGENTS.md");
  const text = readFileSync(notes, "utf8")
    .replace(/<!-- livery:begin -->[\s\S]*<!-- livery:end -->\n?/, "")
    .replace(/## Interface\n[\s\S]*?(?=## )/, "")
    .replace(/, `pnpm test:e2e`[^.]*\./, ".");
  writeFileSync(notes, `${text.trim()}\n`);

  const path = join(folder, "package.json");
  const manifest = readJson<Record<"scripts" | "dependencies" | "devDependencies", object>>(path);
  const without = (all: object, has: (name: string) => boolean) =>
    Object.fromEntries(Object.entries(all).filter(([name]) => has(name)));
  writeJson(path, {
    ...manifest,
    scripts: without(manifest.scripts, (one) => one !== "test:e2e"),
    dependencies: without(manifest.dependencies, (one) => /^react(-dom)?$/.test(one)),
    devDependencies: without(
      manifest.devDependencies,
      (one) => !/playwright|^@types\/d3/.test(one),
    ),
  });
  // The lock file has to say the same as package.json.
  const { code, err, out } = await install(folder, false);
  if (code !== 0) throw new Error(`The packages could not be installed: ${err || out}`);
}

export interface Wishes {
  style?: string | undefined;
  /** The project to begin with, in place of the application of the trials. */
  from?: string | undefined;
  /** Where the site is that the sentence names. */
  site: string;
}

/** Puts a fresh copy of the application into a folder, with one commit, and says what to tell the agent. */
export async function prepare(name: string, folder: string, { style, from, site }: Wishes) {
  const task = tasks.tasks[name];
  if (!task)
    throw new Error(
      `There is no task "${name}". There are: ${Object.keys(tasks.tasks).join(", ")}.`,
    );
  const to = resolve(folder);
  if (existsSync(to)) throw new Error(`${folder} exists. Name a folder that does not.`);
  if (to.startsWith(repository))
    throw new Error("Name a folder outside of this clone. The agent would find the answers in it.");
  const application = resolve(from ?? join(repository, tasks.application));
  copyKept(application, to);

  const before = styleOf(to);
  const wanted = task.sentence.includes("{page}") ? style : before?.id;
  if (!wanted) throw new Error("Name the style that the agent is told to use: --style <name>.");
  if (!existsSync(join(repository, "styles", wanted)))
    throw new Error(`There is no style "${wanted}".`);
  if (task.begins === "without an interface") await withoutInterface(to);
  else {
    if (!before) throw new Error(`${from} has no style, and this task begins with an interface.`);
    if (name === "redo" && before.id === wanted)
      throw new Error(`The project has ${before.words} already.`);
    // The command and the skills are those of this clone, as if the style had come from it.
    if (readLock(to)) {
      const { code, err } = await run(to, [
        process.execPath,
        join(repository, "cli/bin/livery.js"),
        "use",
        before.id,
      ]);
      if (code !== 0) throw new Error(err);
    }
    const { code, err, out } = await install(to);
    if (code !== 0) throw new Error(`The packages could not be installed: ${err || out}`);
  }
  commit(to, "Loans");

  const sentence = task.sentence.replace("{page}", `${site}/${wanted}.md`);
  const begun: Begun = {
    task: name,
    sentence,
    style: wanted,
    application: from ? "a result of an earlier run" : tasks.application,
    start: git(to, "rev-parse", "HEAD").trim(),
    on: new Date().toISOString().slice(0, 10),
  };
  writeJson(noteOf(folder), begun);
  return begun;
}
