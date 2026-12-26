import { machines } from "../data/machines.ts";
import { RunFormPage, type RunFormPageProps } from "../pages/run-form.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, Sent } from "./shared.tsx";

/** Those that a version may go to before it is released. */
const forTests = machines.filter(({ tags }) => tags.includes("staging"));
const idsIn = (wanted: string) =>
  forTests
    .filter(({ region, group }) => `${region}/${group}` === wanted)
    .filter(({ condition }) => condition !== "unknown")
    .map(({ id }) => id);
const edge = idsIn("Singapore/edge");

const runForm = (props: Partial<RunFormPageProps> = {}) =>
  framed(
    "runs",
    <RunFormPage
      versions={["portal v2.15.0-rc.1", "tracking-api v3.3.0-rc.2", "depot-sync v1.9.0-rc.1"]}
      machines={forTests}
      attended={edge.slice(0, 1)}
      defaultOpen={["Singapore", "Singapore/edge"]}
      onStart={nothing}
      {...props}
    />,
  );

export const screens = {
  "run-form": () =>
    runForm({
      defaultChosen: [...edge.slice(1, 3), ...idsIn("Singapore/web"), ...idsIn("上海/web")],
    }),
  "run-form.mistakes": () => <Sent>{runForm()}</Sent>,
} satisfies Screens;
