import { ago, days, hours, minutes } from "./clock.ts";
import { type Actor, agents, people } from "./people.ts";
import { chance } from "./random.ts";

export type SecretKind = "password" | "key" | "certificate" | "note";

export interface Secret {
  readonly id: string;
  readonly name: string;
  readonly kind: SecretKind;
  readonly account: string | null;
  readonly folder: string;
  /** People and teams who can read it. */
  readonly readers: readonly string[];
  readonly readerCount: number;
  readonly changed: string;
  readonly read: string | null;
  /** The day after which it is no longer valid. */
  readonly expires: string | null;
}

export interface Folder {
  readonly id: string;
  readonly name: string;
  readonly parent?: string;
}

export const folders: readonly Folder[] = [
  { id: "production", name: "Production" },
  { id: "databases", name: "Databases", parent: "production" },
  { id: "partners", name: "Partner APIs", parent: "production" },
  { id: "certificates", name: "Certificates", parent: "production" },
  { id: "staging", name: "Staging" },
  { id: "shanghai", name: "上海仓储" },
  { id: "break-glass", name: "Break glass" },
  { id: "office", name: "Office" },
];

const names = [
  "tracking-db",
  "label-printer",
  "route-planner",
  "sms-gateway",
  "customs-broker",
  "billing-export",
  "map-tiles",
  "backup-storage",
] as const;

function secret(index: number): Secret {
  const luck = chance(index * 37 + 1);
  const kind = luck.pick(["password", "password", "key", "key", "certificate", "note"]);
  const readers = luck.pick([
    ["Platform"],
    ["Platform", "Tracking"],
    ["Billing"],
    ["上海仓储", "Depots"],
  ]);
  return {
    id: `s-${index}`,
    name: `${luck.pick(names)} ${luck.pick(["production", "staging", "read only", "admin", "2026"])} ${index}`,
    kind,
    account:
      kind === "password" ? luck.pick(["postgres", "deploy", "readonly", "svc_labels"]) : null,
    folder: luck.pick(folders).id,
    readers,
    readerCount: luck.whole(readers.length, 24),
    changed: ago(luck.whole(hours(4), days(500))),
    read: luck.is(0.1) ? null : ago(luck.whole(minutes(3), days(60))),
    expires: kind === "certificate" ? ago(-luck.whole(days(3), days(300))) : null,
  };
}

export const trackingSecret: Secret = {
  id: "s-tracking",
  name: "Tracking database",
  kind: "password",
  account: "tracking_app",
  folder: "databases",
  readers: ["Platform", "Tracking", "deploy-bot"],
  readerCount: 17,
  changed: ago(days(112)),
  read: ago(minutes(26)),
  expires: null,
};

export const secrets: readonly Secret[] = [
  trackingSecret,
  {
    ...secret(500),
    id: "s-label",
    name: "快递面单接口密钥",
    kind: "key",
    account: null,
    folder: "shanghai",
    readers: ["上海仓储"],
    readerCount: 11,
    expires: ago(-days(9)),
  },
  ...Array.from({ length: 310 }, (_, index) => secret(index)),
];

/** How many secrets there are in each folder, with those in the folders in it. */
export const folderCounts: ReadonlyMap<string, number> = new Map(
  folders.map(({ id }) => {
    const inside = [id, ...folders.filter(({ parent }) => parent === id).map((one) => one.id)];
    return [id, secrets.filter(({ folder }) => inside.includes(folder)).length];
  }),
);

/** Who has read the password of the tracking database. */
export const trackingReadings: readonly {
  readonly id: string;
  readonly by: Actor;
  readonly at: string;
  readonly address: string;
}[] = [
  { id: "1", by: agents.deploy, at: ago(minutes(26)), address: "10.20.0.31" },
  ...[2, 1, 6, 0].flatMap((index, place) => {
    const by = people[index];
    const at = ago(hours(3 + place * 31));
    return by ? [{ id: String(place + 2), by, at, address: `198.51.100.${23 + place * 41}` }] : [];
  }),
];

/** Not a secret of anything: words, so that nobody takes it for one. */
export const examplePassword = "example-only-harbour-violet-ladder-47";
export const exampleToken = "tw_example_not_a_real_token_0000";
