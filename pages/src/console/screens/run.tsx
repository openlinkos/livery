import { ago, minutes } from "../data/clock.ts";
import { failedLog, runLog, runSteps } from "../data/output.ts";
import { agents } from "../data/people.ts";
import { RunPage, type RunPageProps } from "../pages/run.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const runPage = (props: Partial<RunPageProps> = {}) =>
  framed(
    "runs",
    <RunPage
      state="running"
      by={agents.deploy}
      started={ago(minutes(14))}
      took={minutes(14)}
      done={27}
      total={48}
      steps={runSteps}
      lines={runLog}
      onStop={nothing}
      onContinue={nothing}
      onPutBack={nothing}
      {...props}
    />,
  );

export const screens = {
  run: () => runPage(),
  "run.failed": () =>
    runPage({
      state: "failed",
      steps: runSteps.map((step) => (step.id === "fleet" ? { ...step, state: "failed" } : step)),
      lines: failedLog,
    }),
} satisfies Screens;
