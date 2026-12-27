import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { readJson, repository, writeJson } from "./tools.ts";

export interface Count {
  all: number;
  passed: number;
}
export interface Layer {
  /** Links, fields and forms, or places in which a fact stands. */
  there: number;
  /** Entries of what is not there any more, or not on the page where it was. One can speak of several places. */
  open: number;
  /** Could not be compared. */
  unseen: number;
}

/** One run of a task, as `score` measured it. */
export interface Run {
  /** The day, the task, the style and a number. It is the name of the file. */
  id: string;
  date: string;
  task: string;
  sentence: string;
  application: string;
  /** The style at the start, when there was one, and the style at the end. */
  from?: string;
  to: string;
  model?: string;
  minutes?: number;
  /** Calls of tools. */
  calls?: number;
  scoredWith: string;
  /** Types, build and all tests pass. */
  usable: boolean;
  works: {
    types: boolean;
    build: boolean;
    logic: Count;
    browser?: Count;
    lockfile?: string;
    commit?: string;
  };
  /** What the tests of the project expect, beside what they expected at the start. */
  tests: {
    /** Files of tests that are different. */
    files: string[];
    /** Expectations at the start. */
    expected: number;
    skipped: number;
    /** Expectations that read differently, by the file that they are in. */
    other: { path: string; gone: string[]; now: string[] }[];
  };
  check: {
    errors: number;
    /** Of these, in files of the style that nobody had changed. */
    ofStyle: number;
    look: number;
    notLooked: number;
    rules: Record<string, number>;
  };
  compare?: {
    /** With the number of links, fields and sent forms at the start. */
    wiring: Layer & { all: number };
    flows: { done: number; all: number; undone: string[] };
    facts: Layer;
    /** What is not there. `named`: the agent said so itself. It is left out when the report was not kept. */
    open: { id: string; what: string; where: string[]; named?: boolean }[];
    differences: string[];
  };
  /** Changed in the copy of the style. */
  style: { files: number; added?: number; removed?: number };
  /** Changed outside of the styles. */
  source: { files: number; added: number; removed: number };
  /** Places with something that only the old style has. */
  left?: number;
  note?: string;
}

const folder = join(repository, "trials/runs");

export const runs = (): Run[] =>
  (existsSync(folder) ? readdirSync(folder) : [])
    .filter((one) => one.endsWith(".json"))
    .sort()
    .map((one) => readJson<Run>(join(folder, one)));

/** Writes a run down under the next free number of its day, or in place of the one that is named. */
export function keep(run: Run, id?: string): Run {
  const style = run.to.split(" ")[0]?.toLowerCase();
  const name = `${run.date}-${run.task}-${style}`;
  const taken = new Set(runs().map((one) => one.id));
  let number = 1;
  while (taken.has(`${name}-${number}`)) number++;
  const kept = { ...run, id: id ?? `${name}-${number}` };
  writeJson(join(folder, `${kept.id}.json`), kept);
  return kept;
}
