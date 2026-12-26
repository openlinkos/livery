import { runs } from "../data/runs.ts";
import { RunsPage, type RunsPageProps } from "../pages/runs.tsx";
import type { Screens } from "./screens.ts";
import { framed } from "./shared.tsx";

const runList = (props: Partial<RunsPageProps> = {}) =>
  framed("runs", <RunsPage runs={runs} {...props} />);

export const screens = {
  runs: () => runList(),
  "runs.open": () => runList({ defaultOpen: ["2138"] }),
} satisfies Screens;
