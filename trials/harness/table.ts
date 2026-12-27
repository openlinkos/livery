import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rules } from "../../cli/src/rules.ts";
import { count } from "../../cli/src/say.ts";
import { nameOf } from "../../site/src/sources/repository.ts";
import { type Run, runs } from "./runs.ts";
import { repository } from "./tools.ts";

const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");

const passed = ({ works: { logic, browser } }: Run) =>
  `${logic.passed + (browser?.passed ?? 0)}/${logic.all + (browser?.all ?? 0)}`;
const flows = ({ compare }: Run) => (compare ? `${compare.flows.done}/${compare.flows.all}` : "—");
/** The name of a style without its version. */
const name = (style: string) => style.replace(/ \S+$/, "");

/** What the short table says. It stands in the record and on the site. */
const words = {
  en: {
    head: [
      "Run",
      "Task",
      "Model",
      "Time",
      "Usable",
      "Tests",
      "Links",
      "Flows",
      "Differences",
      "Errors",
    ],
    minutes: (one: number) => `${one} min`,
    yes: "Yes",
    no: "No",
  },
  zh: {
    head: ["试验", "任务", "模型", "用时", "能否使用", "测试", "链接", "流程", "不同", "错误"],
    minutes: (one: number) => `${one} 分钟`,
    yes: "能",
    no: "不能",
  },
};
/** The day and the number of a run, in one line of a narrow column. */
const dayOf = ({ date, id }: Run, language: keyof typeof words) =>
  `${new Date(`${date}T12:00Z`).toLocaleDateString(language === "en" ? "en-GB" : "zh-CN", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  })} #${id.split("-").at(-1)}`.replaceAll(" ", "\u00a0");

const short = (all: Run[], language: keyof typeof words) => {
  const { head, minutes, yes, no } = words[language];
  return table(
    head,
    all.map((run) => [
      `[${dayOf(run, language)}](runs/README.md#${run.id})`,
      `\`${run.task}\`, ${run.from && name(run.from) !== name(run.to) ? `${name(run.from)} → ` : ""}${name(run.to)}`,
      run.model ?? "—",
      run.minutes ? minutes(run.minutes) : "—",
      run.usable ? yes : no,
      passed(run),
      run.compare ? `${run.compare.wiring.there}/${run.compare.wiring.all}` : "—",
      flows(run),
      run.compare ? String(run.compare.facts.open + run.compare.facts.unseen) : "—",
      String(run.check.errors),
    ]),
  );
};

const changed = ({ files, added, removed }: Run["style"]) =>
  files === 0
    ? "Nothing"
    : count(files, "file") +
      (added === undefined
        ? ""
        : `, ${count(added, "line")} added and ${(removed ?? 0).toLocaleString("en")} removed`);
const isIt = (one: boolean) => (one ? "Yes" : "No");

/** Everything that was measured of one run. */
function whole(run: Run): string {
  const { works, tests, check, compare } = run;
  const now = tests.other.reduce((sum, one) => sum + one.gone.length, 0);
  const named = compare?.open.filter((one) => one.named).length;
  const rows: [string, string | undefined][] = [
    ["Sentence", run.sentence],
    ["Application", `${run.application}${run.from ? `, in ${run.from}` : ""}`],
    ["Style at the end", run.to],
    ["Model", run.model],
    ["Time", run.minutes && `${run.minutes} minutes`],
    ["Calls of tools", run.calls && String(run.calls)],
    ["Usable", isIt(run.usable)],
    ["The types are right", isIt(works.types)],
    ["It builds", isIt(works.build)],
    ["Lock file of the packages", works.lockfile],
    ["Commit", works.commit],
    ["Tests of the logic", `${works.logic.passed} of ${works.logic.all} pass`],
    [
      "Tests in the browser",
      works.browser && `${works.browser.passed} of ${works.browser.all} pass`,
    ],
    ["Files of tests changed", String(tests.files.length)],
    ["Expectations of the tests that read differently", `${now} of ${tests.expected}`],
    ["Tests skipped", tests.skipped > 0 ? String(tests.skipped) : undefined],
    [
      "`livery check`",
      `${count(check.errors, "error")}, ${check.look} to look at, ${check.notLooked} not looked at${check.ofStyle > 0 ? `. ${check.ofStyle} of the errors lie in files of the style that nobody had changed` : ""}`,
    ],
    ["Left of the old style", run.left === undefined ? undefined : count(run.left, "place")],
    [
      "Links, fields and sent forms",
      compare && `${compare.wiring.there} of ${compare.wiring.all} are there`,
    ],
    [
      "Flows",
      compare &&
        `${compare.flows.done} of ${compare.flows.all} can be done${compare.flows.undone.length > 0 ? `. Not: ${compare.flows.undone.join(", ")}` : ""}`,
    ],
    [
      "Facts and capabilities",
      compare &&
        `There in ${count(compare.facts.there, "place")}, ${count(compare.facts.open, "difference")}${compare.facts.unseen > 0 ? `, ${compare.facts.unseen} not compared` : ""}`,
    ],
    [
      "Differences that the agent named",
      compare?.open.some((one) => one.named !== undefined)
        ? `${named} of ${compare.open.length}`
        : compare && "Its answer was not kept",
    ],
    ["Changed in the copy of the style", changed(run.style)],
    ["Changed outside of the styles", changed(run.source)],
    ["Scored with", run.scoredWith],
    ["Note", run.note],
  ].filter((one): one is [string, string] => Boolean(one[1])) as [string, string][];
  // In the order of the rules, because some of them refer to the one before.
  const errors = Object.entries(rules).flatMap(([rule, { what }]) => {
    const number = check.rules[rule];
    return number ? [[`\`${rule}\``, String(number), what]] : [];
  });
  const open = compare?.open.map((one) => [
    one.what,
    one.where.join(", "),
    ...(one.named === undefined ? [] : [isIt(one.named)]),
  ]);
  const hasNamed = compare?.open.some((one) => one.named !== undefined);
  return [
    `## ${run.id}`,
    table(["Measured", "Result"], rows as string[][]),
    errors.length > 0 &&
      `### Errors of livery check\n\n${table(["Rule", "Places", "What it says"], errors)}`,
    open &&
      open.length > 0 &&
      `### Facts and capabilities that differ\n\n${table(["What", "Where it was before", ...(hasNamed ? ["Named by the agent"] : [])], open)}`,
    compare &&
      compare.differences.length > 0 &&
      `### Other differences\n\n${compare.differences.map((one) => `- ${one}`).join("\n")}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

const begin = "<!-- runs:begin, written by `node trials/run.ts table` -->";
const end = "<!-- runs:end -->";
/** The text with a new table between the two marks. */
export function filled(text: string, language: keyof typeof words, all = runs()): string {
  const [from, to] = [text.indexOf(begin), text.indexOf(end)];
  if (from < 0 || to < from) throw new Error("The record has no place for the table of the runs.");
  return `${text.slice(0, from + begin.length)}\n\n${short(all, language)}\n\n${text.slice(to)}`;
}

/** Every run with everything that was measured. */
export const wholeOf = (all = runs()) =>
  `# Runs

Every run of a [trial](../README.md) with all that was measured. \`node trials/run.ts table\` writes this page from the JSON files beside it. They also hold every expectation of the tests that reads differently now.

${[...all].reverse().map(whole).join("\n\n")}
`;

export const records = {
  whole: join(repository, "trials/runs/README.md"),
  en: join(repository, "trials/loans.md"),
  zh: join(repository, "site/content/zh/trials/loans.md"),
};

/** Writes the tables anew. A Chinese record that said the same as the English one still does afterwards. */
export function writeTables() {
  const read = (path: string) => readFileSync(path, "utf8");
  const [before, chinese] = [read(records.en), read(records.zh)];
  const after = filled(before, "en");
  writeFileSync(records.whole, wholeOf());
  writeFileSync(records.en, after);
  writeFileSync(
    records.zh,
    filled(chinese, "zh").replace(
      `<!-- English: ${nameOf(before)} -->`,
      `<!-- English: ${nameOf(after)} -->`,
    ),
  );
}
