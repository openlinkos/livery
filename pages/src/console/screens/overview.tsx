import { alertDays, alerts, alertTeams, openAlerts } from "../data/alerts.ts";
import { hours } from "../data/clock.ts";
import { course, machines } from "../data/machines.ts";
import { monitorEntries } from "../data/monitors.ts";
import { services } from "../data/services.ts";
import type { ConsoleFrameProps } from "../frame.tsx";
import { OverviewPage, type OverviewPageProps, WelcomePage } from "../pages/overview.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

/** The page without its frame, for whoever has another one. */
export const overviewPage = (props: Partial<OverviewPageProps> = {}) => (
  <OverviewPage
    figures={{
      alerts: openAlerts,
      alertsBefore: openAlerts - 7,
      offline: 8,
      machines: machines.length,
      response: 214,
      responseBefore: 231,
      responses: course(3, {
        from: hours(24),
        step: hours(1),
        count: 24,
        middle: 214,
        swing: 60,
      }).map(({ value }) => value),
      uptime: 99.94,
    }}
    services={services}
    urgent={alerts.filter(({ severe, state }) => severe && state === "open").slice(0, 5)}
    alertDays={alertDays}
    alertTeams={alertTeams}
    entries={monitorEntries}
    onReload={nothing}
    {...props}
  />
);

const overview = (props: Partial<OverviewPageProps> = {}, extra?: Partial<ConsoleFrameProps>) =>
  framed("overview", overviewPage(props), extra);

export const screens = {
  overview: () => overview(),
  "overview.first-use": () =>
    framed("overview", <WelcomePage done={["machine"]} />, { openAlerts: 0, notices: [] }),
  "overview.loading": () =>
    overview({
      figures: { alerts: null, offline: null, machines: null, response: null, uptime: null },
      services: [],
      urgent: [],
      alertDays: [],
      alertTeams: [],
      entries: [],
      busy: true,
    }),
  "overview.part-failed": () => overview({ historyFailed: true }),
  "overview.searching": () => overview({}, { defaultSearching: true }),
  "overview.notified": () => overview({}, { defaultNoticing: true }),
} satisfies Screens;
