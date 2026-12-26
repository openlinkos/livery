import { ago, days, hours, minutes, now } from "./clock.ts";
import { chance } from "./random.ts";

/** In what condition a machine is. The words for it are in the copy, the status in `conditions.ts`. */
export type MachineCondition = "up" | "strained" | "offline" | "maintenance" | "unknown";

export interface Machine {
  readonly id: string;
  readonly name: string;
  /** What the owner wrote about it, in whatever language. */
  readonly description: string;
  readonly region: string;
  readonly group: string;
  readonly address: string;
  readonly condition: MachineCondition;
  /** In percent, or `null` while it does not answer. */
  readonly cpu: number | null;
  /** In bytes. */
  readonly memory: { readonly used: number | null; readonly total: number };
  readonly disk: { readonly used: number | null; readonly total: number };
  readonly started: string | null;
  readonly seen: string;
  readonly agent: string;
  readonly system: string;
  readonly tags: readonly string[];
}

const gigabyte = 1e9;

export const regions = ["Frankfurt", "Singapore", "Virginia", "São Paulo", "上海"] as const;
export const groups = ["web", "tracking", "scanners", "databases", "build", "edge"] as const;

const short: Readonly<Record<string, string>> = {
  Frankfurt: "fra",
  Singapore: "sin",
  Virginia: "iad",
  "São Paulo": "gru",
  上海: "sha",
};
const about: Readonly<Record<string, readonly string[]>> = {
  web: ["Customer portal", "Front end", "Label service"],
  tracking: ["Tracking API", "Event intake", "Route planner"],
  scanners: ["Gateway for parcel scanners", "仓库扫描网关", "Sorting line"],
  databases: ["PostgreSQL replica", "Redis", "Search index"],
  build: ["CI runner", "Image builder"],
  edge: ["Reverse proxy", "TLS termination"],
};

function machine(index: number): Machine {
  const luck = chance(index * 97 + 11);
  const region = luck.pick([
    "Frankfurt",
    "Frankfurt",
    "Singapore",
    "Virginia",
    "São Paulo",
    "上海",
  ]);
  const group = luck.pick([
    "web",
    "tracking",
    "scanners",
    "scanners",
    "databases",
    "build",
    "edge",
  ]);
  const condition: MachineCondition = luck.is(0.955)
    ? "up"
    : luck.pick(["strained", "strained", "offline", "maintenance", "unknown"]);
  const silent = condition === "offline" || condition === "unknown";
  const memory = luck.pick([8, 16, 16, 32, 64]) * gigabyte;
  const disk = luck.pick([80, 160, 320, 960, 1920]) * gigabyte;
  const number = String(index + 1).padStart(4, "0");
  return {
    id: `m-${number}`,
    name: `${group === "databases" ? "db" : group === "scanners" ? "scan" : group}-${short[region]}-${number}`,
    description: luck.pick(about[group] ?? ["Server"]),
    region,
    group,
    address: `10.${20 + (index % 5)}.${Math.floor(index / 250)}.${(index % 250) + 4}`,
    condition,
    cpu: silent ? null : condition === "strained" ? luck.whole(88, 99) : luck.whole(2, 71),
    memory: { total: memory, used: silent ? null : memory * luck.between(0.2, 0.86) },
    disk: {
      total: disk,
      used: silent ? null : disk * (condition === "strained" ? 0.93 : luck.between(0.1, 0.8)),
    },
    started: silent ? null : ago(luck.whole(hours(3), days(210))),
    seen: silent ? ago(luck.whole(minutes(8), days(4))) : ago(luck.whole(1, 25)),
    agent: luck.pick(["3.8.2", "3.8.2", "3.8.2", "3.8.1", "3.7.9"]),
    system: luck.pick(["Debian 13", "Debian 13", "Ubuntu 24.04", "Alpine 3.23"]),
    tags: luck.is(0.7) ? ["production"] : luck.pick([["staging"], ["staging", "spot"], []]),
  };
}

/** The ones that other pages speak about. */
const named: readonly Machine[] = [
  {
    ...machine(0),
    id: "db-primary",
    name: "db-primary",
    description: "PostgreSQL primary of the tracking database",
    region: "Frankfurt",
    group: "databases",
    address: "10.20.0.4",
    condition: "up",
    cpu: 41,
    memory: { total: 64 * gigabyte, used: 47.3 * gigabyte },
    disk: { total: 960 * gigabyte, used: 803 * gigabyte },
    started: ago(days(41) + hours(6)),
    seen: ago(4),
    agent: "3.8.2",
    system: "Debian 13",
    tags: ["production", "tracking", "backup nightly"],
  },
  {
    ...machine(1),
    id: "scan-sha-gateway",
    name: "scan-sha-gateway",
    description: "上海浦东仓库扫描网关",
    region: "上海",
    group: "scanners",
    address: "10.24.0.9",
    condition: "offline",
    cpu: null,
    memory: { total: 16 * gigabyte, used: null },
    disk: { total: 160 * gigabyte, used: null },
    started: null,
    seen: ago(minutes(11)),
    agent: "3.8.1",
    system: "Ubuntu 24.04",
    tags: ["production", "仓库"],
  },
];

export const machines: readonly Machine[] = [
  ...named,
  ...Array.from({ length: 1282 }, (_, index) => machine(index + 2)),
];

const names = [
  "warehouse-automation-controller-frankfurt-hall-7-conveyor-line-north-0004",
  "上海浦东国际机场第三货运区自动分拣系统主控服务器（备用）",
  "customer-portal.blue.production.eu-central.brindle.example.com",
  "KundenportalLastverteilerProduktionsumgebungFrankfurtZwei",
  "x",
] as const;

/** Names as people write them when nobody stops them: long, without spaces, in Chinese, one letter. */
export const longNamed: readonly Machine[] = names.map((name, index) => ({
  ...machine(4000 + index),
  id: `long-${index}`,
  name,
  description:
    index === 1
      ? "负责第三货运区全部二十四条分拣线的调度，停机会影响整个华东地区的当日达包裹"
      : "Drives the conveyor belts between the sorting line and the loading docks 12 to 48, and nobody dares to restart it before nine",
  tags: ["production", "do-not-restart-without-calling-the-depot-first", "自动分拣"],
}));

/** What a chart shows: a value for each interval, with the moment. */
export function course(
  seed: number,
  {
    from,
    step,
    count,
    middle,
    swing,
    floor = 0,
    ceiling = Number.POSITIVE_INFINITY,
  }: {
    readonly from: number;
    readonly step: number;
    readonly count: number;
    readonly middle: number;
    readonly swing: number;
    readonly floor?: number;
    readonly ceiling?: number;
  },
): readonly { readonly at: string; readonly value: number }[] {
  const luck = chance(seed);
  const start = Date.parse(now) - from * 1000;
  let drift = 0;
  return Array.from({ length: count }, (_, index) => {
    drift = drift * 0.86 + luck.between(-1, 1) * swing * 0.35;
    const wave = Math.sin((index / count) * Math.PI * 4 + seed) * swing * 0.5;
    const value = Math.min(ceiling, Math.max(floor, middle + wave + drift));
    return {
      at: new Date(start + index * step * 1000).toISOString(),
      value: Math.round(value * 100) / 100,
    };
  });
}
