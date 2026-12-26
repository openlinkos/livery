import { ProblemPage } from "../pages/problem.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

export const screens = {
  problem: () => framed(undefined, <ProblemPage problem="not-found" />),
  "problem.no-access": () => framed("vault", <ProblemPage problem="no-access" onAsk={nothing} />),
  "problem.failed": () =>
    framed(undefined, <ProblemPage problem="failed" report="f-20260312-7K41" onRetry={nothing} />),
} satisfies Screens;
