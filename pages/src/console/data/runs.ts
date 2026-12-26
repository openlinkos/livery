import { ago, hours, minutes } from "./clock.ts";
import { type Line, runLog, runSteps, type Step } from "./output.ts";
import { type Actor, agents, people } from "./people.ts";
import { chance } from "./random.ts";

export type RunState = "running" | "done" | "failed" | "stopped";

export interface RunStep {
  readonly id: Step;
  readonly at?: string;
  readonly state: "done" | "running" | "waiting" | "failed";
}

/** One time that a new version went out to machines. */
export interface Run {
  readonly id: string;
  /** What went out: the program and its version. */
  readonly name: string;
  readonly state: RunState;
  readonly by: Actor;
  readonly started: string;
  /** In seconds. */
  readonly took: number;
  /** How many machines have it, and how many should. */
  readonly done: number;
  readonly total: number;
  readonly steps: readonly RunStep[];
  /** The last of what it wrote. */
  readonly lines: readonly Line[];
}

const programs = ["portal", "tracking-api", "depot-sync", "label-printer", "billing-export"];

/** A run that has ended, with the steps that it came to. */
function ended(index: number): Run {
  const luck = chance(index * 17 + 11);
  const name = `${luck.pick(programs)} v${luck.whole(0, 3)}.${luck.whole(2, 40)}.${luck.whole(0, 6)}`;
  const total = luck.pick([12, 24, 48, 96, 212]);
  const state = luck.is(0.86) ? "done" : "stopped";
  const start = index * hours(5) + luck.whole(minutes(5), hours(4));
  const took = luck.whole(minutes(6), minutes(31));
  const done = state === "done" ? total : 3;
  const at = (share: number) => ago(start - Math.round(took * share));
  const machine = (nth: number) => `web-fra-${String(nth).padStart(4, "0")}`;
  return {
    id: String(2140 - index),
    name,
    state,
    by: luck.is(0.7) ? agents.deploy : (people[luck.whole(0, 5)] ?? agents.deploy),
    started: ago(start),
    took,
    done,
    total,
    steps: [
      { id: "build", at: at(0), state: "done" },
      { id: "test", at: at(0.2), state: "done" },
      { id: "canary", at: at(0.5), state: "done" },
      ...(state === "done"
        ? ([
            { id: "fleet", at: at(0.6), state: "done" },
            { id: "verify", at: at(1), state: "done" },
          ] as const)
        : ([
            { id: "fleet", state: "waiting" },
            { id: "verify", state: "waiting" },
          ] as const)),
    ],
    lines: Array.from({ length: 5 }, (_, nth) => ({
      id: String(nth),
      at: at(1 - (4 - nth) * 0.01),
      source: nth === 4 ? "deploy" : machine(done - 3 + nth),
      text:
        nth < 4
          ? `GET /healthz 200 in ${luck.whole(24, 90)} ms`
          : state === "done"
            ? `${done} of ${total} machines run ${name}`
            : `stopped by hand: ${done} of ${total} machines run ${name}`,
      ...(nth === 4 && { status: state === "done" ? ("success" as const) : ("warning" as const) }),
    })),
  };
}

const running: Run = {
  id: "2140",
  name: "portal v2.14.0",
  state: "running",
  by: agents.deploy,
  started: ago(minutes(14)),
  took: minutes(14),
  done: 27,
  total: 48,
  steps: runSteps,
  lines: runLog.slice(-5),
};

const failed: Run = {
  id: "2138",
  name: "scan-gateway v0.41.0",
  state: "failed",
  by: people[2] ?? agents.deploy,
  started: ago(hours(9)),
  took: minutes(11),
  done: 26,
  total: 48,
  steps: [
    { id: "build", at: ago(hours(9)), state: "done" },
    { id: "test", at: ago(hours(9) - minutes(2)), state: "done" },
    { id: "canary", at: ago(hours(9) - minutes(6)), state: "done" },
    { id: "fleet", at: ago(hours(9) - minutes(11)), state: "failed" },
    { id: "verify", state: "waiting" },
  ],
  lines: [
    { text: "start scan-gateway v0.41.0", source: "gateway-fra-0027" },
    {
      text: "GET /healthz 503 in 5000 ms, trying again (2 of 3)",
      source: "gateway-fra-0027",
      status: "warning" as const,
    },
    {
      text: 'GET /healthz 503 in 5000 ms: relation "parcel_labels" does not exist',
      source: "gateway-fra-0027",
      status: "danger" as const,
    },
    {
      text: "stopped after 1 of 48 machines failed. 26 run v0.41.0, 21 still run v0.40.2, 1 answers nothing",
      source: "deploy",
      status: "danger" as const,
    },
  ].map((line, index) => ({
    ...line,
    id: String(index),
    at: ago(hours(9) - minutes(11) + (4 - index) * 7),
  })),
};

/** The runs of the last days, the latest first. */
export const runs: readonly Run[] = [
  running,
  ended(1),
  failed,
  ...Array.from({ length: 37 }, (_, index) => ended(index + 3)),
];
