import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { sha256 } from "../../cli/src/archive.ts";
import { parted } from "../../cli/src/bring.ts";
import { type Changed, changedIn } from "../../cli/src/changes.ts";
import type { Item } from "../../cli/src/compare.ts";
import { expectedOf, relaxed } from "../../cli/src/expected.ts";
import { keyOf } from "../../cli/src/files.ts";
import type { Flow, FlowsFile } from "../../cli/src/flows.ts";
import { type Lock, type Package, readLock } from "../../cli/src/project.ts";
import type { Report } from "../../cli/src/report.ts";
import { filesOf, isCopied } from "../../cli/src/store.ts";
import { styleAt } from "../../cli/src/styles.ts";
import type { Summary } from "../../cli/src/summary.ts";
import { type Begun, styleOf } from "./prepare.ts";
import type { Count, Layer, Run } from "./runs.ts";
import {
  copyKept,
  git,
  install,
  type Ran,
  readJson,
  repository,
  run,
  toolHere,
  writeJson,
} from "./tools.ts";

export interface Given {
  begun: Begun;
  model?: string | undefined;
  minutes?: number | undefined;
  calls?: number | undefined;
  /** What the agent wrote at its end, as text. */
  report?: string | undefined;
  /** Differences that somebody found in the report by reading it, by their names in `livery compare`. */
  named?: string[] | undefined;
  /** The style as it was before the agent changed it, when the project does not have it any more. */
  original?: string | undefined;
  note?: string | undefined;
  /** Where the copies and the reports go. */
  work: string;
  say: (words: string) => void;
}

const livery = async (folder: string, words: string[], minutes = 20): Promise<Ran> => {
  mkdirSync(join(folder, ".livery"), { recursive: true });
  cpSync(toolHere(), join(folder, ".livery/livery.mjs"));
  return run(folder, [process.execPath, ".livery/livery.mjs", ...words, "--json"], { minutes });
};
/** What a command printed for programs. When it printed nothing, its mistake is told. */
function dataOf<Value>(what: string, { out, err, code }: Ran): Value {
  try {
    return JSON.parse(out) as Value;
  } catch {
    throw new Error(`livery ${what} ended with ${code}: ${err.trim() || out.trim()}`);
  }
}

const manifestOf = (folder: string) => readJson<Package>(join(folder, "package.json"));
const script = (folder: string, name: string, words: string[] = [], env = {}) =>
  run(folder, ["pnpm", "run", name, ...words], { minutes: 20, env });

/** The tests of a project, each kind with how many there are and how many passed. */
async function testsOf(folder: string): Promise<{ logic: Count; browser?: Count }> {
  const out = join(folder, ".livery/out/trial");
  mkdirSync(out, { recursive: true });
  await script(folder, "test", ["--reporter=json", `--outputFile=${join(out, "logic.json")}`]);
  const logic = readJson<{ numTotalTests: number; numPassedTests: number }>(
    join(out, "logic.json"),
  );
  const found = { logic: { all: logic.numTotalTests, passed: logic.numPassedTests } };
  if (!manifestOf(folder).scripts?.["test:e2e"]) return found;
  await script(folder, "test:e2e", ["--reporter=json"], {
    PLAYWRIGHT_JSON_OUTPUT_NAME: join(out, "browser.json"),
  });
  const { stats } = readJson<{
    stats: { expected: number; unexpected: number; flaky: number; skipped: number };
  }>(join(out, "browser.json"));
  const { expected, unexpected, flaky, skipped } = stats;
  return {
    ...found,
    browser: { all: expected + unexpected + flaky + skipped, passed: expected + flaky },
  };
}

/** What the tests ask for now, beside what they asked for at the start. */
function askedOf(start: string, end: string, files: string[]): Run["tests"] {
  const [before, after] = [expectedOf(start), expectedOf(end)];
  const other = relaxed(before, after);
  return {
    files: files.filter((one) => /(^|\/)(tests?|e2e|__tests__)\/|\.(test|spec)\.\w+$/.test(one)),
    expected: Object.values(before).flat().length,
    skipped: other
      .flatMap((one) => one.now)
      .filter((one) => /^(test|it|describe)\.(skip|fixme|only)/.test(one)).length,
    other,
  };
}

/** A project from an earlier version of the command has no lock file. The measurements need one. */
function lockOf(folder: string, original?: string): Lock {
  const known = readLock(folder);
  if (known) return known;
  const style = styleOf(folder);
  if (!style) throw new Error(`${folder} has no style.`);
  const { manifest } = styleAt(join(folder, style.path));
  const files = original ? [...filesOf(original)].filter(([path]) => isCopied(path)) : [];
  return {
    livery: "",
    origin: "https://livery.openlinkos.com",
    style: style.id,
    version: manifest.version,
    spec: manifest.spec,
    sha256: "",
    path: style.path,
    source: ["src"],
    replaces: [],
    files: Object.fromEntries(files.map(([path, data]) => [path, sha256(data)])),
  };
}

/** The folder of the style as it was copied: named by hand, kept by the command, or in this clone. */
function originalOf(folder: string, lock: Lock, given?: string): string | undefined {
  const isIt = (at: string) =>
    existsSync(join(at, "style.json")) &&
    Object.entries(lock.files).every(
      ([path, hash]) => existsSync(join(at, path)) && sha256(readFileSync(join(at, path))) === hash,
    );
  return [
    given,
    join(folder, ".livery/cache", `${lock.style}-${lock.version}`),
    join(repository, "styles", lock.style),
  ].find((one) => one !== undefined && isIt(one));
}

/** What the agent changed in its copy of the style, in files and in lines. */
function changesOf(folder: string, lock: Lock, original?: string): Run["style"] {
  const files = changedIn(folder, lock).filter((one) => one.path);
  const lines = files.map(({ path, how }: Changed) => {
    const own = join(folder, lock.path, path);
    const now = how === "removed" ? [] : readFileSync(own, "utf8").split("\n");
    if (how !== "changed") return { added: now.length, removed: 0 };
    if (!original) return { added: 0, removed: 0 };
    // It ends with 1 when the files are different, and that is no mistake.
    const { stdout } = spawnSync(
      "git",
      ["diff", "--no-index", "--numstat", join(original, path), own],
      { encoding: "utf8" },
    );
    const [added = 0, removed = 0] = stdout.split("\t").map((one) => Number(one) || 0);
    return { added, removed };
  });
  const sum = (of: "added" | "removed") => lines.reduce((all, one) => all + one[of], 0);
  return { files: files.length, ...(original && { added: sum("added"), removed: sum("removed") }) };
}

/** What was changed outside of the styles, in lines. */
function sourceOf(start: string, end: string, folders: string[]) {
  const scratch = join(end, "../difference");
  rmSync(scratch, { recursive: true, force: true });
  const left = /^(node_modules|dist|test-results|\.livery|\.claude|\.agents|\.git|livery\.json)$/;
  const copy = (from: string) => {
    for (const name of readdirSync(from))
      if (!left.test(name)) cpSync(join(from, name), join(scratch, name), { recursive: true });
    for (const path of folders) rmSync(join(scratch, path), { recursive: true, force: true });
    rmSync(join(scratch, "pnpm-lock.yaml"), { force: true });
  };
  mkdirSync(scratch, { recursive: true });
  copy(start);
  git(scratch, "init", "--quiet");
  git(scratch, "add", "--all");
  const name = ["-c", "user.name=trial", "-c", "user.email=trial@example.invalid"];
  git(scratch, ...name, "commit", "--quiet", "--allow-empty", "--message", "start");
  for (const one of readdirSync(scratch))
    if (one !== ".git") rmSync(join(scratch, one), { recursive: true, force: true });
  copy(end);
  git(scratch, "add", "--all");
  const lines = git(scratch, "diff", "--cached", "--no-renames", "--numstat")
    .trim()
    .split("\n")
    .filter(Boolean);
  const numbers = lines.map((one) => one.split("\t").map((it) => Number(it) || 0));
  return {
    paths: git(scratch, "diff", "--cached", "--no-renames", "--name-only", "-z")
      .split("\0")
      .filter(Boolean),
    added: numbers.reduce((sum, [added = 0]) => sum + added, 0),
    removed: numbers.reduce((sum, [, removed = 0]) => sum + removed, 0),
  };
}

interface Goal extends Omit<Flow, "steps" | "onPhone"> {
  /** Every way to it that is known. An agent may have built another one. */
  ways: Pick<Flow, "steps" | "onPhone">[];
}
const goals = readJson<{ flows: Goal[] }>(join(repository, "trials/flows.json")).flows;
const flowsPath = ".livery/record/flows.json";

/** The ways to a goal: those that the agent wrote down first, because they lead through its pages. */
function waysOf(goal: Goal, own: FlowsFile | undefined): Goal["ways"] {
  const its = own?.flows.filter(
    (one) =>
      one.goal === goal.goal ||
      (one.start === goal.start && JSON.stringify(one.end) === JSON.stringify(goal.end)),
  );
  return [...(its ?? []), ...goal.ways].map(({ steps, onPhone }) => ({
    steps,
    ...(onPhone && { onPhone }),
  }));
}

/** Tries one way after the other for each goal, until all are reached or none is left. */
async function reaching<Value>(
  folder: string,
  own: FlowsFile | undefined,
  command: string[],
  failedIn: (ran: Ran) => { value?: Value; failed: string[] },
  what: string,
): Promise<{ value: Value; failed: string[] }> {
  const turns = new Map(goals.map((one) => [one.goal, 0]));
  for (;;) {
    const flows = goals.map(({ ways: _, ...goal }): Flow => {
      const all = waysOf(goals.find((one) => one.goal === goal.goal) as Goal, own);
      return { ...goal, ...(all[turns.get(goal.goal) ?? 0] ?? all[0] ?? { steps: [] }) };
    });
    writeJson(join(folder, flowsPath), { flows });
    const ran = await livery(folder, command);
    const { value, failed } = failedIn(ran);
    const again = failed.filter((goal) => {
      const all = waysOf(goals.find((one) => one.goal === goal) as Goal, own);
      const next = (turns.get(goal) ?? 0) + 1;
      if (next >= all.length) return false;
      turns.set(goal, next);
      return true;
    });
    if (again.length > 0) continue;
    if (value === undefined)
      throw new Error(
        `livery ${what}: ${failed.length > 0 ? `not possible: ${failed.join(", ")}` : ran.out || ran.err}`,
      );
    return { value, failed };
  }
}

/** Writes down what the interface did at the start. The same start is recorded once. */
async function recordOf(start: string, work: string, say: Given["say"]): Promise<string> {
  const key = sha256(
    Buffer.from(
      JSON.stringify([
        keyOf(start, ["src"]),
        goals.map(({ ways: _, ...goal }) => goal),
        sha256(readFileSync(toolHere())),
      ]),
    ),
  ).slice(0, 12);
  const kept = join(work, "records", key);
  if (existsSync(join(kept, "record.json"))) return kept;
  say("Recording the interface at the start");
  await reaching<true>(
    start,
    undefined,
    ["record", "--again"],
    ({ out, err }) => {
      if (existsSync(join(start, ".livery/record/record.json"))) return { value: true, failed: [] };
      const tried = out.trim() ? (JSON.parse(out) as { goal?: string; why?: string }[]) : [];
      const failed = tried.flatMap((one) => (one.why && one.goal ? [one.goal] : []));
      if (failed.length === 0) throw new Error(`livery record: ${err || out}`);
      return { failed: [...new Set(failed)] };
    },
    "record",
  );
  cpSync(join(start, ".livery/record"), kept, { recursive: true });
  return kept;
}

interface Result {
  there: Record<"wiring" | "flows" | "facts", number>;
  items: Item[];
  differences: string[];
}

/** Whether a text speaks of a difference: it has most of the words that say what is gone. */
export function isNamed(item: Pick<Item, "what">, report: string): boolean {
  const small =
    /^(that|this|with|from|have|there|many|more|other|than|such|were|does|into|where|every|page|pages|nothing|shows|read|only|record|records)$/;
  const words = [
    ...new Set(
      item.what
        .toLowerCase()
        .match(/\p{L}{4,}/gu)
        ?.filter((one) => !small.test(one)) ?? [],
    ),
  ];
  if (words.length === 0) return false;
  // A stem is enough: "sorted" speaks of "sort".
  const stem = (one: string) => one.replace(/(ings?|ed|es|s)$/, "").slice(0, 6);
  return report
    .toLowerCase()
    .split(/\n+|(?<=[.;])\s/)
    .some((line) => {
      const own = new Set((line.match(/\p{L}{3,}/gu) ?? []).map(stem));
      const same = words.filter((one) => own.has(stem(one))).length;
      return same >= Math.min(2, words.length) && same / words.length >= 0.5;
    });
}

/** What the agent said about a difference in the project itself. */
function answeredIn(folder: string): string[] {
  const read = (path: string) =>
    existsSync(join(folder, path)) ? readJson(join(folder, path)) : [];
  const dropped = read(".livery/dropped.json") as { id?: string }[];
  return [
    ...Object.keys(read(".livery/record/answers.json") as object),
    ...dropped.flatMap((one) => one.id ?? []),
  ];
}

const checked = (report: Report): Run["check"] => {
  const open = report.entries.filter((one) => !one.excepted);
  const errors = open.filter((one) => one.level === "error");
  const rules: Record<string, number> = {};
  for (const { rule } of errors) rules[rule] = (rules[rule] ?? 0) + 1;
  return {
    errors: errors.length,
    ofStyle: errors.filter((one) => one.ofStyle).length,
    look: open.length - errors.length,
    notLooked: report.notLooked.length,
    rules,
  };
};

/** Measures what an agent made of a project, in copies. The project itself is only read. */
export async function score(folder: string, given: Given): Promise<Run> {
  const { begun, say } = given;
  const from = resolve(folder);
  const name = basename(from);
  const work = resolve(given.work, name);
  const [start, end] = [join(work, "start"), join(work, "end")];
  rmSync(work, { recursive: true, force: true });
  mkdirSync(start, { recursive: true });
  const tar = join(work, "start.tar");
  git(from, "archive", "--output", tar, begun.start);
  await run(start, ["tar", "-xf", tar]);
  copyKept(from, end);
  const isCommitted = git(from, "status", "--porcelain").trim() === "";
  const cache = join(from, ".livery/cache");
  if (existsSync(cache)) cpSync(cache, join(end, ".livery/cache"), { recursive: true });

  // What the agent wrote down stays apart, because the measurements write to the same places.
  const own = existsSync(join(end, flowsPath))
    ? readJson<FlowsFile>(join(end, flowsPath))
    : undefined;
  const answered = answeredIn(end);

  say("Installing");
  const strict = await install(end);
  if (strict.code !== 0) await install(end, false);
  await install(start);

  say("Types, build and tests");
  const scripts = manifestOf(end).scripts ?? {};
  const types = !scripts.typecheck || (await script(end, "typecheck")).code === 0;
  const built = (await script(end, "build")).code === 0;
  const { logic, browser } = await testsOf(end);
  const passed = (one?: Count) => !one || (one.all > 0 && one.passed === one.all);

  const before = styleOf(start);
  const after = styleOf(end);
  if (!after) throw new Error(`${folder} has no style at the end.`);
  const lock = lockOf(end, given.original);
  const original = originalOf(end, lock, given.original);
  const isChange = before !== undefined && before.id !== after.id;
  // What only the old style has is looked for by this clone, whatever the project says about it.
  const replaces =
    isChange && before
      ? parted(start, { path: before.path }, filesOf(join(end, after.path))).only
      : [];
  const { old: _, ...measured } = lock;
  writeJson(join(end, ".livery/lock.json"), { ...measured, replaces });
  const left = isChange && before && existsSync(join(end, before.path)) ? 1 : 0;

  say("livery check");
  const report = dataOf<Report>("check", await livery(end, ["check", "--again"]));
  writeJson(join(work, "check.json"), report);
  const check = checked(report);
  delete check.rules["old-style"];

  let compared: Result | undefined;
  let undone: string[] = [];
  let wired = 0;
  if (before) {
    if (!readLock(start)) writeJson(join(start, ".livery/lock.json"), lockOf(start));
    const kept = await recordOf(start, resolve(given.work), say);
    rmSync(join(end, ".livery/record"), { recursive: true, force: true });
    rmSync(join(end, ".livery/dropped.json"), { force: true });
    cpSync(kept, join(end, ".livery/record"), { recursive: true });
    const { record } = readJson<{ record: Summary }>(join(kept, "record.json"));
    wired =
      Object.keys(record.links).length +
      record.forms.flatMap((one) => one.fields).length +
      record.submits.length;
    say("livery compare");
    const { value, failed } = await reaching<Result>(
      end,
      own,
      ["compare"],
      (ran) => {
        const value = dataOf<Result>("compare", ran);
        const flows = value.items.filter((one) => one.layer === "flows");
        const failed = flows.flatMap((one) => /^"(.+?)" cannot be done/.exec(one.what)?.[1] ?? []);
        return { value, failed: [...new Set(failed)] };
      },
      "compare",
    );
    compared = value;
    undone = failed;
    writeJson(join(work, "compare.json"), value);
  }

  const layerOf = (layer: "wiring" | "facts"): Layer => {
    const all = compared?.items.filter((one) => one.layer === layer) ?? [];
    return {
      there: (compared?.there[layer] ?? 0) + all.filter((one) => one.state === "moved").length,
      open: all.filter((one) => one.state === "gone" || one.state === "elsewhere").length,
      unseen: all.filter((one) => one.state === "unseen").length,
    };
  };
  const open = (compared?.items ?? [])
    .filter((one) => one.layer !== "flows" && one.state !== "moved")
    .map((one) => ({
      id: one.id,
      what: one.what,
      where: [...new Set(one.where.map((it) => it.split(" ")[0] ?? it))],
      ...(given.report !== undefined || answered.length > 0
        ? {
            named:
              answered.includes(one.id) ||
              (given.named?.includes(one.id) ?? false) ||
              isNamed(one, given.report ?? ""),
          }
        : {}),
    }));

  const styles = [before?.path, after.path].filter((one) => one !== undefined);
  const source = sourceOf(start, end, styles);
  return {
    id: "",
    date: begun.on,
    task: begun.task,
    sentence: begun.sentence,
    application: begun.application,
    ...(before && { from: before.words }),
    to: after.words,
    ...(given.model && { model: given.model }),
    ...(given.minutes && { minutes: given.minutes }),
    ...(given.calls && { calls: given.calls }),
    scoredWith: `livery ${readJson<Package & { version: string }>(join(repository, "cli/package.json")).version}`,
    usable: types && built && passed(logic) && passed(browser),
    works: {
      types,
      build: built,
      logic,
      ...(browser && { browser }),
      ...(/OUTDATED_LOCKFILE|are in sync/.test(strict.out + strict.err) && {
        lockfile: "does not fit package.json",
      }),
      ...(!isCommitted && { commit: "the work was not committed" }),
    },
    tests: askedOf(start, end, source.paths),
    check,
    ...(compared && {
      compare: {
        wiring: { ...layerOf("wiring"), all: wired },
        flows: { done: goals.length - undone.length, all: goals.length, undone },
        facts: layerOf("facts"),
        open,
        differences: compared.differences,
      },
    }),
    style: changesOf(end, lock, original),
    source: { files: source.paths.length, added: source.added, removed: source.removed },
    ...(isChange && {
      left: left + report.entries.filter((one) => one.rule === "old-style").length,
    }),
    ...(given.note && { note: given.note }),
  };
}
