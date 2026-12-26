// What a condition means for a person. The words are in the copy, the look is up to the style.
import type { StatusBadgeProps } from "@openlinkos/livery";
import type { AlertState } from "./data/alerts.ts";
import type { HandheldCondition } from "./data/handhelds.ts";
import type { MachineCondition } from "./data/machines.ts";
import type { MonitorCondition } from "./data/monitors.ts";
import type { RunState, RunStep } from "./data/runs.ts";

type Status = StatusBadgeProps["status"];

export const machineStatus: Readonly<Record<MachineCondition, Status>> = {
  up: "success",
  strained: "warning",
  offline: "danger",
  maintenance: "info",
  unknown: "neutral",
};

export const monitorStatus: Readonly<Record<MonitorCondition, Status>> = {
  up: "success",
  slow: "warning",
  down: "danger",
  paused: "neutral",
  waiting: "neutral",
};

export const runStatus: Readonly<Record<RunState, Status>> = {
  running: "info",
  done: "success",
  failed: "danger",
  stopped: "warning",
};

/** What a step has come to. One that waits has nothing to say yet. */
export const stepStatus = {
  done: "success",
  running: "info",
  failed: "danger",
  waiting: undefined,
} as const satisfies Record<RunStep["state"], Status | undefined>;

export const handheldStatus: Readonly<Record<HandheldCondition, Status>> = {
  ready: "success",
  low: "warning",
  silent: "danger",
  locked: "neutral",
};

export const alertStatus: Readonly<Record<AlertState, Status>> = {
  open: "danger",
  taken: "info",
  muted: "neutral",
};
