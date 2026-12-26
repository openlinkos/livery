import { groupedMonitors, monitors } from "../data/monitors.ts";
import { MonitorsPage, type MonitorsPageProps } from "../pages/monitors.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const monitorList = (props: Partial<MonitorsPageProps> = {}) =>
  framed(
    "monitors",
    <MonitorsPage
      monitors={monitors}
      onPause={nothing}
      onDuplicate={nothing}
      onDelete={nothing}
      {...props}
    />,
  );

export const screens = {
  monitors: () => monitorList(),
  "monitors.first-use": () => monitorList({ monitors: [] }),
  "monitors.loading": () => monitorList({ monitors: [], busy: true }),
  "monitors.nested": () => monitorList({ monitors: groupedMonitors }),
} satisfies Screens;
