import { ago, days, hours, minutes } from "../data/clock.ts";
import {
  deployedAt,
  depotSync,
  downEntries,
  downTimes,
  monitorEntries,
  monitors,
  places,
  requests,
  responseTimes,
  slowAt,
  trackingApi,
} from "../data/monitors.ts";
import { MonitorPage, type MonitorPageProps } from "../pages/monitor.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const ninety = Array.from({ length: 3 }, (_, index) =>
  (monitors[index + 4] ?? trackingApi).history.map((day, place) => ({
    ...day,
    id: `${index}-${place}`,
    start: ago(days(90 - index * 30 - place)),
  })),
).flat();

const monitorPage = (props: Partial<MonitorPageProps> = {}) =>
  framed(
    "monitors",
    <MonitorPage
      id="tracking-api"
      monitor={trackingApi}
      figures={{ day: 99.94, month: 99.98, average: 214, averageBefore: 196, slowest: 1042 }}
      days={ninety}
      times={responseTimes}
      events={[{ id: "deploy", at: deployedAt, version: "v2.14.0" }]}
      stretch={{ kind: "slow", start: slowAt, end: ago(hours(7) + minutes(3)) }}
      requests={requests}
      entries={monitorEntries}
      places={places}
      onPeriodChange={nothing}
      onReload={nothing}
      onAct={nothing}
      {...props}
    />,
  );

const unmeasured = { day: null, month: null, average: null, slowest: null };

export const screens = {
  monitor: () => monitorPage(),
  "monitor.down": () =>
    monitorPage({
      id: "depot-sync",
      monitor: depotSync,
      figures: { day: 98.11, month: 98.71, average: 187, averageBefore: 184, slowest: 912 },
      times: downTimes,
      events: [{ id: "deploy", at: ago(minutes(13)), version: "v0.41.0" }],
      stretch: { kind: "down", start: ago(minutes(11)) },
      entries: downEntries,
      places: places.map((place) => ({
        ...place,
        condition: "down",
        response: null,
      })),
    }),
  "monitor.new": () =>
    monitorPage({
      id: "customs-broker",
      monitor: {
        ...trackingApi,
        id: "customs-broker",
        name: "customs-broker",
        target: "https://customs.example.com/v2/status",
        condition: "waiting",
        checked: null,
      },
      figures: unmeasured,
      days: [],
      times: [],
      events: [],
      requests: [],
      entries: [],
      places: places.map((place) => ({ ...place, condition: "waiting", response: null })),
    }),
  "monitor.loading": () =>
    monitorPage({
      monitor: null,
      figures: unmeasured,
      days: [],
      times: [],
      events: [],
      requests: [],
      entries: [],
      places: [],
    }),
  "monitor.failed": () => monitorPage({ times: [], events: [], timesFailed: true }),
} satisfies Screens;
