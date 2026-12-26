import { ago, days, hours, minutes } from "./clock.ts";
import { machines } from "./machines.ts";
import { monitors } from "./monitors.ts";
import { chance } from "./random.ts";

export type AlertState = "open" | "taken" | "muted";
export type AlertReason = "down" | "offline" | "disk" | "memory" | "slow" | "certificate";

export interface Alert {
  readonly id: string;
  /** What it is about: a machine or a monitor. */
  readonly subject: string;
  readonly href: string;
  readonly reason: AlertReason;
  /** What was measured: percent, milliseconds, days, seconds, as the reason says. */
  readonly value: number;
  readonly limit: number;
  readonly severe: boolean;
  readonly state: AlertState;
  readonly by: string | null;
  readonly since: string;
  readonly team: string;
  /** How often it happened in the last 30 days. */
  readonly times: number;
}

const values: Readonly<Record<AlertReason, (luck: ReturnType<typeof chance>) => [number, number]>> =
  {
    down: (luck) => [minutes(luck.whole(1, 190)), 60],
    offline: (luck) => [minutes(luck.whole(6, 300)), 300],
    disk: (luck) => [luck.whole(91, 99), 90],
    memory: (luck) => [luck.whole(93, 99), 92],
    slow: (luck) => [luck.whole(1010, 4200), 1000],
    certificate: (luck) => [luck.whole(1, 13), 14],
  };

const busyStates = ["taken", "taken", "taken", "taken", "muted", "muted", "muted"] as const;

function alert(index: number): Alert {
  const luck = chance(index * 71 + 29);
  const reason = luck.pick(["down", "offline", "disk", "disk", "memory", "slow", "certificate"]);
  const aboutMachine = reason === "offline" || reason === "disk" || reason === "memory";
  const at = luck.whole(3, aboutMachine ? 1200 : 180);
  const subject = (aboutMachine ? machines[at]?.name : monitors[at]?.name) ?? "web-fra-0003";
  const id = (aboutMachine ? machines[at]?.id : monitors[at]?.id) ?? "m-0003";
  const [value, limit] = values[reason](luck);
  const state: AlertState = index < 9 ? "open" : luck.pick(["open", ...busyStates]);
  return {
    id: `a-${4100 - index}`,
    subject,
    href: `/${aboutMachine ? "machines" : "monitors"}/${id}`,
    reason,
    value,
    limit,
    severe: reason === "down" || reason === "offline" || value > 97,
    state,
    by:
      state === "taken"
        ? luck.pick(["Tomasz Wierling", "Mei Lindholt", "沈知遥", "triage-agent"])
        : null,
    since: ago(minutes(14) + index * luck.whole(300, 2400)),
    team: luck.pick(["Tracking", "Depots", "Platform", "Billing", "上海仓储"]),
    times: luck.whole(1, 23),
  };
}

const raised: readonly Alert[] = [
  {
    id: "a-4102",
    subject: "depot-sync",
    href: "/monitors/depot-sync",
    reason: "down",
    value: minutes(11),
    limit: 60,
    severe: true,
    state: "open",
    by: null,
    since: ago(minutes(11)),
    team: "Depots",
    times: 3,
  },
  {
    id: "a-4101",
    subject: "scan-sha-gateway",
    href: "/machines/scan-sha-gateway",
    reason: "offline",
    value: minutes(11),
    limit: 300,
    severe: true,
    state: "open",
    by: null,
    since: ago(minutes(11) + 24),
    team: "上海仓储",
    times: 1,
  },
  ...Array.from({ length: 235 }, (_, index) => alert(index)),
];

/** The newest first. */
export const alerts = raised.toSorted((a, b) => b.since.localeCompare(a.since));

export const openAlerts = alerts.filter(({ state }) => state === "open").length;

/** How many open alerts each team has, the most first. */
export const alertTeams: readonly { readonly team: string; readonly open: number }[] = [
  ...new Set(alerts.map(({ team }) => team)),
]
  .map((team) => ({
    team,
    open: alerts.filter((one) => one.state === "open" && one.team === team).length,
  }))
  .toSorted((a, b) => b.open - a.open);

/** What has happened to the first one so far. */
export type AlertEvent = "raised" | "told" | "tried" | "seen";
export const alertEntries: readonly {
  readonly id: string;
  readonly at: string;
  readonly event: AlertEvent;
  readonly by?: { readonly name: string; readonly kind: "person" | "agent" };
}[] = [
  { id: "4", at: ago(minutes(3)), event: "seen", by: { name: "Mei Lindholt", kind: "person" } },
  { id: "3", at: ago(minutes(9)), event: "tried", by: { name: "triage-agent", kind: "agent" } },
  { id: "2", at: ago(minutes(10)), event: "told" },
  { id: "1", at: ago(minutes(11)), event: "raised" },
];

/** What a person who was away finds under the bell. */
export type NoticeEvent = "down" | "invited" | "renewed" | "backup";
export const notices: readonly {
  readonly id: string;
  readonly at: string;
  readonly event: NoticeEvent;
  readonly unread?: true;
}[] = [
  { id: "4", at: ago(minutes(11)), event: "down", unread: true },
  { id: "3", at: ago(hours(1)), event: "invited", unread: true },
  { id: "2", at: ago(hours(8)), event: "backup" },
  { id: "1", at: ago(days(1)), event: "renewed" },
];

/** How many alerts there were on each of the last 14 days, by how much they mattered. */
export const alertDays = Array.from({ length: 14 }, (_, index) => {
  const luck = chance(index + 900);
  return {
    id: String(index),
    start: ago(days(13 - index)).slice(0, 10),
    values: { severe: luck.whole(0, 9), other: luck.whole(4, 31) },
  };
});
