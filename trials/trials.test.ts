import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { tasks } from "./harness/prepare.ts";
import { runs } from "./harness/runs.ts";
import { isNamed } from "./harness/score.ts";
import { filled, records, wholeOf } from "./harness/table.ts";
import { repository } from "./harness/tools.ts";

const read = (path: string) => readFileSync(path, "utf8");

describe("the trials", () => {
  it("shows every run as it was measured: node trials/run.ts table", () => {
    expect(read(records.whole)).toBe(wholeOf());
    for (const language of ["en", "zh"] as const)
      expect(read(records[language])).toBe(filled(read(records[language]), language));
  });

  it("names every run by its day, its task and its style", () => {
    for (const run of runs()) {
      const style = run.to.replace(/ \S+$/, "").toLowerCase();
      expect(run.id).toMatch(new RegExp(`^${run.date}-${run.task}-${style}-\\d+$`));
      expect(Object.keys(tasks.tasks)).toContain(run.task);
    }
  });

  it("says in the record what is said to an agent", () => {
    const record = read(records.en);
    const example: Record<string, string> = { build: "ledger", redo: "docket" };
    for (const [name, { sentence }] of Object.entries(tasks.tasks))
      expect(record).toContain(
        sentence.replace("{page}", `https://livery.openlinkos.com/${example[name]}.md`),
      );
  });

  it("knows whether an agent has named a difference, also in other forms of the words", () => {
    const sort = { what: "Put the records of all states in one order, such as by date" };
    const fold = { what: "Fold the side menu away, so that the page has more room" };
    const report = `All pages were redone.
- The records of all states can no longer be put in one order: Docket orders inside each state.
- The menu is a column of signs.`;
    expect(isNamed(sort, report)).toBe(true);
    expect(isNamed(fold, report)).toBe(false);
    expect(isNamed(fold, "The side menu does not fold any more.")).toBe(true);
  });

  it("has no command in the application, because every copy gets the one of the clone", () => {
    expect(existsSync(join(repository, tasks.application, ".livery/lock.json"))).toBe(true);
    expect(existsSync(join(repository, tasks.application, ".livery/livery.mjs"))).toBe(false);
  });
});
