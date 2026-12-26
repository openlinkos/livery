import { ago, days, hours, minutes } from "./clock.ts";
import { course } from "./machines.ts";
import { chance } from "./random.ts";

/** A group is asked nothing itself: it is as good as the monitors in it. */
export type MonitorKind = "http" | "tcp" | "ping" | "certificate" | "job" | "group";
export type MonitorCondition = "up" | "slow" | "down" | "paused" | "waiting";

export interface Interval {
  readonly id: string;
  readonly start: string;
  readonly condition: MonitorCondition;
  /** How long it was down, in seconds. */
  readonly down?: number;
}

export interface Monitor {
  readonly id: string;
  readonly name: string;
  readonly kind: MonitorKind;
  readonly target: string;
  readonly service: string;
  /** The group that it belongs to. */
  readonly parent?: string;
  readonly condition: MonitorCondition;
  /** The last response in milliseconds. */
  readonly response: number | null;
  /** In percent of the last 30 days. */
  readonly uptime: number | null;
  /** In seconds. */
  readonly every: number;
  readonly checked: string | null;
  /** The last 30 days, a day each. */
  readonly history: readonly Interval[];
}

export const services = ["Tracking", "Portal", "Depots", "Billing", "上海仓储"] as const;

function history(
  seed: number,
  condition: MonitorCondition,
  count = 30,
  each = days(1),
): Interval[] {
  const luck = chance(seed);
  return Array.from({ length: count }, (_, index): Interval => {
    const isLast = index === count - 1;
    const down = !isLast && luck.is(0.03);
    return {
      id: String(index),
      start: ago((count - index) * each),
      condition: isLast ? condition : down ? "down" : luck.is(0.05) ? "slow" : "up",
      ...(down && { down: minutes(luck.whole(2, 47)) }),
      ...(isLast && condition === "down" && { down: minutes(11) }),
    };
  });
}

const things = [
  "tracking-api",
  "event-intake",
  "customer-portal",
  "label-printer",
  "route-planner",
  "depot-sync",
  "billing-export",
  "sms-gateway",
  "webhooks",
  "scan-gateway",
  "search",
  "status-page",
] as const;

function monitor(index: number): Monitor {
  const luck = chance(index * 53 + 3);
  const service = luck.pick(services);
  const kind = luck.pick(["http", "http", "http", "tcp", "ping", "certificate", "job"]);
  const condition: MonitorCondition = luck.is(0.93)
    ? "up"
    : luck.pick(["slow", "slow", "down", "paused"]);
  const thing = luck.pick(things);
  const place = luck.pick(["fra", "sin", "iad", "gru", "sha"]);
  const name = `${thing}-${place}-${index}`;
  return {
    id: name,
    name,
    kind,
    service,
    target:
      kind === "http"
        ? `https://${thing}.${place}.example.com/healthz`
        : `${thing}.${place}.example.com`,
    condition,
    response:
      condition === "down" || condition === "paused" || kind === "job" || kind === "certificate"
        ? null
        : condition === "slow"
          ? luck.whole(900, 2400)
          : luck.whole(18, 420),
    uptime:
      condition === "paused" ? null : 100 - luck.between(0, 0.4) - (condition === "down" ? 1.8 : 0),
    every: luck.pick([30, 60, 60, 300]),
    checked: condition === "paused" ? ago(luck.whole(days(2), days(20))) : ago(luck.whole(2, 58)),
    history: history(index, condition),
  };
}

/** The monitor that has a page of its own. */
export const trackingApi: Monitor = {
  id: "tracking-api",
  name: "tracking-api",
  kind: "http",
  service: "Tracking",
  target: "https://tracking.example.com/healthz",
  condition: "up",
  response: 214,
  uptime: 99.94,
  every: 60,
  checked: ago(18),
  history: history(77, "up"),
};

export const depotSync: Monitor = {
  id: "depot-sync",
  name: "depot-sync",
  kind: "http",
  service: "Depots",
  target: "https://depot-sync.example.com/healthz",
  condition: "down",
  response: null,
  uptime: 98.71,
  every: 30,
  checked: ago(9),
  history: history(41, "down"),
};

export const monitors: readonly Monitor[] = [
  trackingApi,
  depotSync,
  {
    ...monitor(900),
    id: "scan-gateway-sha",
    name: "上海浦东仓库扫描网关",
    kind: "ping",
    service: "上海仓储",
    target: "scan-sha-gateway.example.com",
    condition: "down",
    response: null,
    history: history(12, "down"),
  },
  ...Array.from({ length: 183 }, (_, index) => monitor(index)),
];

const order: readonly MonitorCondition[] = ["down", "slow", "waiting", "paused", "up"];
/** What a whole is like when its parts are like this. */
export const worst = (conditions: readonly MonitorCondition[]): MonitorCondition =>
  order.find((condition) => conditions.includes(condition)) ?? "up";

/** A service as a monitor of its own, and the first few monitors that belong to it. */
function group(service: string): readonly Monitor[] {
  const own = monitors.filter((one) => one.service === service).slice(0, 6);
  const [first] = own;
  if (!first) return [];
  const measured = own.flatMap(({ uptime }) => uptime ?? []);
  return [
    {
      id: service,
      name: service,
      kind: "group",
      target: "",
      service,
      condition: worst(own.map(({ condition }) => condition)),
      response: null,
      uptime: measured.reduce((sum, uptime) => sum + uptime, 0) / measured.length,
      every: 60,
      checked: first.checked,
      history: first.history.map((day, index) => ({
        ...day,
        condition: worst(own.map(({ history: days }) => days[index]?.condition ?? "up")),
      })),
    },
    ...own.map((one) => ({ ...one, parent: service })),
  ];
}

/** The same in groups, and two that belong to none. */
export const groupedMonitors: readonly Monitor[] = [
  ...services.flatMap(group),
  ...monitors.slice(-2),
];

const span = { from: hours(24), step: minutes(10), count: 144 } as const;

/** Response times of the last day from three places, with half an hour at night in which it was slow. */
export const responseTimes = (
  [
    ["fra", 190, 60],
    ["sin", 340, 90],
    ["iad", 262, 70],
  ] as const
).map(([id, middle, swing], place) => ({
  id,
  points: course(place + 5, { ...span, middle, swing, floor: 40 }).map(({ at, value }, index) => {
    const slow = index >= 96 && index <= 101;
    return { at, value: Math.round(slow ? value * (3.1 - Math.abs(98 - index) * 0.4) : value) };
  }),
}));

/** The last hour of the one that is down: no answer for eleven minutes. */
export const downTimes = [
  {
    id: "fra",
    points: course(9, {
      from: hours(3),
      step: 60,
      count: 180,
      middle: 180,
      swing: 50,
      floor: 40,
    }).map(({ at, value }, index) => ({ at, value: index >= 169 ? null : Math.round(value) })),
  },
];

/** Requests of the last day by how they ended, for each hour. */
export const requests = Array.from({ length: 24 }, (_, index) => {
  const luck = chance(index + 200);
  const busy = 1 + Math.sin(((index - 4) / 24) * Math.PI * 2);
  return {
    id: String(index),
    start: ago(hours(24 - index)),
    values: {
      answered: Math.round(18_000 + busy * 22_000 + luck.between(0, 3000)),
      refused: Math.round(luck.between(20, 420)),
      failed: index === 16 ? 2140 : Math.round(luck.between(0, 60)),
    },
  };
});

export type MonitorEvent =
  | { readonly kind: "recovered"; readonly after: number }
  | { readonly kind: "slow"; readonly response: number }
  | { readonly kind: "down"; readonly reason: "timeout" | "refused" | "status" }
  | { readonly kind: "deployed"; readonly version: string }
  | { readonly kind: "changed"; readonly from: number; readonly to: number }
  | { readonly kind: "paused" };

export interface MonitorEntry {
  readonly id: string;
  readonly at: string;
  readonly by?: { readonly name: string; readonly kind: "person" | "agent" };
  readonly event: MonitorEvent;
}

export const slowAt = ago(hours(8));
export const deployedAt = ago(hours(8) + minutes(6));

export const monitorEntries: readonly MonitorEntry[] = [
  { id: "7", at: ago(hours(7) + minutes(3)), event: { kind: "recovered", after: minutes(57) } },
  { id: "6", at: slowAt, event: { kind: "slow", response: 1042 } },
  {
    id: "5",
    at: deployedAt,
    by: { name: "deploy-bot", kind: "agent" },
    event: { kind: "deployed", version: "v2.14.0" },
  },
  {
    id: "4",
    at: ago(days(2) + hours(3)),
    by: { name: "Mei Lindholt", kind: "person" },
    event: { kind: "changed", from: 300, to: 60 },
  },
  { id: "3", at: ago(days(6) + hours(1)), event: { kind: "recovered", after: minutes(14) } },
  { id: "2", at: ago(days(6) + hours(1) + minutes(14)), event: { kind: "down", reason: "status" } },
];

export const downEntries: readonly MonitorEntry[] = [
  { id: "9", at: ago(minutes(11)), event: { kind: "down", reason: "timeout" } },
  {
    id: "8",
    at: ago(minutes(13)),
    by: { name: "deploy-bot", kind: "agent" },
    event: { kind: "deployed", version: "v0.41.0" },
  },
  { id: "7", at: ago(days(9)), event: { kind: "recovered", after: minutes(6) } },
];

export interface CheckPlace {
  readonly id: string;
  readonly region: string;
  readonly condition: MonitorCondition;
  readonly response: number | null;
  readonly checked: string;
}

export const places: readonly CheckPlace[] = [
  { id: "fra", region: "Frankfurt", condition: "up", response: 188, checked: ago(18) },
  { id: "sin", region: "Singapore", condition: "up", response: 341, checked: ago(21) },
  { id: "iad", region: "Virginia", condition: "slow", response: 912, checked: ago(17) },
];
