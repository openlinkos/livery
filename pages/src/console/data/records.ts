import { ago } from "./clock.ts";
import { machines } from "./machines.ts";
import { type Actor, agents, people } from "./people.ts";
import { chance } from "./random.ts";

export type Deed =
  | "sign-in"
  | "sign-in-refused"
  | "session"
  | "secret-read"
  | "machine-changed"
  | "rule-changed"
  | "member-added"
  | "key-revoked"
  | "command";

/** One line of the audit log. */
export interface AuditRecord {
  readonly id: string;
  readonly at: string;
  readonly by: Actor;
  readonly deed: Deed;
  readonly target: string;
  readonly address: string;
  readonly refused: boolean;
  /** What the thing was and is, for a change. */
  readonly change?:
    | { readonly before: string; readonly after: string }
    /** Of a file on a machine only the changed places are sent, as a unified diff. */
    | { readonly file: string; readonly patch: string };
}

export const recordCount = 18_402;

const rule = (channels: string, after: number) =>
  `name: Nightly backup\nwhen: job.failed\nteam: Platform\nchannels: ${channels}\nrepeat_after: ${after}m\nquiet_hours: none\n`;

/** The one that is shown in full. */
const changed: AuditRecord = {
  id: "r-18401",
  at: ago(54),
  by: people[1] ?? agents.deploy,
  deed: "rule-changed",
  target: "Nightly backup",
  address: "198.51.100.23",
  refused: false,
  change: { before: rule("[mail]", 60), after: rule("[mail, on-call-phone]", 15) },
};

const settings = "/etc/postgresql/17/main/postgresql.conf";

/** What an agent changed in a long file. */
const fileChanged: AuditRecord = {
  id: "r-18398",
  at: ago(147),
  by: agents.patch,
  deed: "machine-changed",
  target: "db-primary",
  address: "10.20.0.31",
  refused: false,
  change: {
    file: settings,
    patch: `--- a${settings}
+++ b${settings}
@@ -128,8 +128,8 @@ max_connections = 200
 # - Memory -
 
-shared_buffers = 12GB
+shared_buffers = 16GB
 huge_pages = try
 #temp_buffers = 8MB
 #max_prepared_transactions = 0
-work_mem = 32MB
+work_mem = 48MB
 #hash_mem_multiplier = 2.0
@@ -236,6 +236,8 @@ wal_level = replica
 # - Checkpoints -
 
 checkpoint_timeout = 15min
+checkpoint_completion_target = 0.9
+checkpoint_warning = 60s
 max_wal_size = 8GB
 min_wal_size = 2GB
 #max_slot_wal_keep_size = -1
`,
  },
};

/** Those who may do more than look, and have been there. */
const active = people.filter(({ role, lastSeen }) => role !== "viewer" && lastSeen !== null);

function record(index: number): AuditRecord {
  if (index === 1) return changed;
  if (index === 4) return fileChanged;
  const luck = chance(index * 13 + 5);
  const program = luck.is(0.22);
  const deed = program
    ? luck.pick(["command", "command", "secret-read", "machine-changed"])
    : luck.pick([
        "sign-in",
        "sign-in",
        "session",
        "session",
        "command",
        "secret-read",
        "machine-changed",
        "sign-in-refused",
        "member-added",
        "key-revoked",
      ]);
  const by = program ? luck.pick([agents.deploy, agents.patch]) : luck.pick(active);
  const machine = machines[luck.whole(0, 1200)]?.name ?? "db-primary";
  const targets: Readonly<Record<Deed, string>> = {
    "sign-in": "Tarnwick",
    "sign-in-refused": "Tarnwick",
    session: machine,
    command: machine,
    "secret-read": luck.pick(["tracking-db password", "label-printer API key", "快递面单接口密钥"]),
    "machine-changed": machine,
    "rule-changed": "Nightly backup",
    "member-added": luck.pick(["Depots", "On call", "上海仓储"]),
    "key-revoked": luck.pick(["ci-deploy", "grafana-read", "old-laptop"]),
  };
  return {
    id: `r-${recordCount - index}`,
    at: ago(20 + index * 32 + luck.whole(0, 30)),
    by,
    deed,
    target: targets[deed],
    address: luck.is(0.1)
      ? `2001:db8:${luck.whole(10, 99)}::${luck.whole(1, 999)}`
      : `198.51.100.${luck.whole(2, 250)}`,
    refused: deed === "sign-in-refused",
  };
}

/** Records are made when a page asks for them, as a server would. */
export const recordPage = (page: number, size: number): readonly AuditRecord[] =>
  Array.from({ length: size }, (_, index) => record((page - 1) * size + index));
