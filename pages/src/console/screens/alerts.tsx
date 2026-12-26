import { alertEntries, alerts } from "../data/alerts.ts";
import { downTimes } from "../data/monitors.ts";
import type { ConsoleFrameProps } from "../frame.tsx";
import { AlertsPage, type AlertsPageProps } from "../pages/alerts.tsx";
import type { Screens } from "./screens.ts";
import { framed, works } from "./shared.tsx";

const alertQueue = (props: Partial<AlertsPageProps> = {}, extra?: Partial<ConsoleFrameProps>) =>
  framed(
    "alerts",
    <AlertsPage
      alerts={alerts}
      entries={alertEntries}
      course={downTimes[0]?.points ?? []}
      onTake={works}
      onSettle={works}
      onMute={works}
      {...props}
    />,
    extra,
  );

export const screens = {
  alerts: () => alertQueue(),
  "alerts.open": () => alertQueue({ defaultOpen: "a-4102" }),
  "alerts.muting": () => alertQueue({ defaultOpen: "a-4102", defaultMuting: true }),
  "alerts.all-clear": () =>
    alertQueue(
      { alerts: alerts.filter(({ state }) => state !== "open") },
      { openAlerts: 0, notices: [] },
    ),
  "alerts.loading": () => alertQueue({ alerts: [], busy: true }),
} satisfies Screens;
