import { ago, minutes, now } from "./clock.ts";
import { chance } from "./random.ts";

export interface Line {
  readonly id: string;
  readonly at: string;
  readonly text: string;
  readonly source?: string;
  readonly status?: "warning" | "danger" | "success";
}

const texts = [
  "checkpoint starting: time",
  "checkpoint complete: wrote 1843 buffers (5.6%); 0 WAL file(s) added, 2 recycled",
  "connection received: host=10.20.0.31 port=52114",
  "connection authorized: user=tracking_app database=tracking SSL enabled (protocol=TLSv1.3)",
  "duration: 12.402 ms  execute: select id, state, moved_at from parcels where id = $1",
  'automatic vacuum of table "tracking.public.events": index scans: 1',
  "duration: 3.118 ms  execute: insert into events (parcel, depot, kind) values ($1, $2, $3)",
] as const;

/** What a database wrote in the last hours: some thousand lines, a few of them long, a few bad. */
export const databaseLog: readonly Line[] = Array.from({ length: 4000 }, (_, index) => {
  const luck = chance(index + 40);
  const at = new Date(Date.parse(now) - (4000 - index) * 3100 + luck.whole(0, 2900)).toISOString();
  const source = luck.is(0.9) ? "postgres" : "backup";
  const id = String(index);
  if (index === 3980) {
    return {
      id,
      at,
      source,
      status: "danger",
      text: "ERROR:  canceling statement due to statement timeout: select p.id, p.state, e.kind, e.depot, e.moved_at from parcels p join events e on e.parcel = p.id where e.moved_at > now() - interval '90 days' and p.customer = $1 order by e.moved_at desc",
    };
  }
  if (index % 397 === 12) {
    return {
      id,
      at,
      source,
      status: "warning",
      text: "WARNING:  could not send WAL to replica db-sin-0042: connection timed out",
    };
  }
  if (index % 911 === 40) {
    return {
      id,
      at,
      source: "backup",
      status: "success",
      text: "backup of tracking finished: 412 GB in 38 min",
    };
  }
  return { id, at, source, text: luck.pick(texts) };
});

/** A run that rolls out a new version, as far as it has come. */
export type Step = "build" | "test" | "canary" | "fleet" | "verify";
export const runSteps: readonly {
  readonly id: Step;
  readonly at?: string;
  readonly state: "done" | "running" | "waiting" | "failed";
}[] = [
  { id: "build", at: ago(minutes(14)), state: "done" },
  { id: "test", at: ago(minutes(11)), state: "done" },
  { id: "canary", at: ago(minutes(6)), state: "done" },
  { id: "fleet", at: ago(minutes(4)), state: "running" },
  { id: "verify", state: "waiting" },
];

const machine = (index: number) => `web-fra-${String(index).padStart(4, "0")}`;

/** What a machine says while it gets the new version. */
const rollOut = [
  "pull registry.example.com/portal:v2.14.0",
  "stop portal, waiting for 12 open requests",
  "start portal v2.14.0",
  "GET /healthz 200 in 41 ms",
];
const built: readonly Line[] = Array.from({ length: 142 }, (_, index) => ({
  id: `b${index}`,
  at: ago(minutes(14) - index * 3),
  source: "builder",
  text:
    index < 60
      ? `step ${1 + Math.floor(index / 5)}/12: layer ${index + 1} of 60`
      : `ok ${index - 59} of 82 test files`,
}));

/** The first 27 machines, one after the other: three to try it on, and then the others. */
export const runLog: readonly Line[] = [
  ...built,
  ...Array.from({ length: 27 * rollOut.length }, (_, index) => {
    const step = index % rollOut.length;
    const trial = 3 * rollOut.length;
    return {
      id: String(index),
      at: ago(index < trial ? minutes(6) - index * 5 : minutes(4) - (index - trial) * 2),
      source: machine(1 + Math.floor(index / rollOut.length)),
      text: rollOut[step] ?? "",
      ...(step === rollOut.length - 1 && { status: "success" as const }),
    };
  }),
];

export const failedLog: readonly Line[] = [
  ...runLog.slice(0, -1),
  {
    id: "x1",
    at: ago(41),
    source: machine(27),
    status: "warning",
    text: "GET /healthz 503 in 5000 ms, trying again (2 of 3)",
  },
  {
    id: "x2",
    at: ago(36),
    source: machine(27),
    status: "danger",
    text: 'GET /healthz 503 in 5000 ms: relation "parcel_labels" does not exist',
  },
  {
    id: "x3",
    at: ago(60),
    source: "deploy",
    status: "danger",
    text: "stopped after 1 of 48 machines failed. 26 run v2.14.0, 21 still run v2.13.6, 1 answers nothing",
  },
];

const green = "\u001B[32m";
const yellow = "\u001B[33m";
const blue = "\u001B[34m";
const bold = "\u001B[1m";
const plain = "\u001B[0m";
const promptOf = (name: string) => `${green}${name}@db-primary${plain}:${blue}~${plain}$ `;
const prompt = promptOf("ines");

/** What stands on the screen of a shell. */
export const shell = [
  "Debian GNU/Linux 13, kernel 6.12.17\r\n",
  "Last login: Thu Mar 12 08:51:20 2026 from 10.20.0.2\r\n\r\n",
  `${prompt}systemctl status postgresql --no-pager\r\n`,
  `${green}●${plain} postgresql.service - PostgreSQL 18 database server\r\n`,
  `     Loaded: loaded (/etc/systemd/system/postgresql.service; ${bold}enabled${plain})\r\n`,
  `     Active: ${green}${bold}active (running)${plain} since Fri 2026-01-30 04:12:09 UTC; 1 month 10 days ago\r\n`,
  "   Main PID: 1184 (postgres)\r\n",
  "      Tasks: 214 (limit: 76996)\r\n",
  "     Memory: 44.1G (peak: 51.8G)\r\n\r\n",
  `${prompt}df -h /var/lib/postgresql\r\n`,
  "Filesystem      Size  Used Avail Use% Mounted on\r\n",
  `/dev/nvme1n1    894G  748G  146G  ${yellow}84%${plain} /var/lib/postgresql\r\n\r\n`,
  `${prompt}`,
].join("");

/** A command of a recorded session: what was typed, and what came, each after some seconds. */
interface Typed {
  readonly text: string;
  /** How long the person thought before it. */
  readonly after: number;
  readonly output: readonly (readonly [number, string])[];
}

const typed: readonly Typed[] = [
  {
    text: "df -h /var/lib/postgresql",
    after: 2.2,
    output: [
      [0.2, "Filesystem      Size  Used Avail Use% Mounted on\r\n"],
      [0, `/dev/nvme1n1    894G  748G  146G  ${yellow}84%${plain} /var/lib/postgresql\r\n`],
    ],
  },
  {
    text: "sudo du -h --max-depth=1 /var/lib/postgresql/18/main | sort -h | tail -4",
    after: 9.4,
    output: [
      [31.5, "1.4G\t/var/lib/postgresql/18/main/pg_xact\r\n"],
      [0, "61G\t/var/lib/postgresql/18/main/pg_wal\r\n"],
      [0, "684G\t/var/lib/postgresql/18/main/base\r\n"],
      [0, "748G\t/var/lib/postgresql/18/main\r\n"],
    ],
  },
  {
    text: "sudo -u postgres vacuumdb --analyze --verbose --table=events tracking",
    after: 74,
    output: [
      [0.4, 'vacuumdb: vacuuming database "tracking"\r\n'],
      [1.1, 'INFO:  vacuuming "tracking.public.events"\r\n'],
      [212, 'INFO:  finished vacuuming "tracking.public.events": index scans: 1\r\n'],
      [0, "pages: 0 removed, 1842114 remain, 402217 scanned (21.83% of total)\r\n"],
      [0, "tuples: 38114902 removed, 291403377 remain\r\n"],
      [6.2, 'INFO:  analyzing "public.events"\r\n'],
    ],
  },
  {
    text: "df -h /var/lib/postgresql",
    after: 5.8,
    output: [
      [0.2, "Filesystem      Size  Used Avail Use% Mounted on\r\n"],
      [0, `/dev/nvme1n1    894G  699G  195G  ${green}79%${plain} /var/lib/postgresql\r\n`],
      [0.1, "Notes: https://wiki.example.com/databases/tracking#disk\r\n"],
    ],
  },
  { text: "exit", after: 18, output: [[0.1, "logout\r\n"]] },
];

type Happened = readonly [number, string | { readonly columns: number; readonly rows: number }];

const recorded = promptOf("mei");

/**
 * A session as it was recorded, with the moment at which each command was typed. After the second
 * command the person has made the window larger.
 */
export const { recording, commands, length } = (() => {
  const events: Happened[] = [[0, recorded]];
  const commands: { id: string; position: number; label: string }[] = [];
  let now = 0;
  const later = (seconds: number) => {
    now = Math.round((now + seconds) * 100) / 100;
    return now;
  };
  for (const [index, { text, after, output }] of typed.entries()) {
    if (index === 2) events.push([later(3), { columns: 110, rows: 26 }]);
    commands.push({ id: String(index), position: later(after), label: text });
    for (const letter of text) events.push([later(0.07), letter]);
    events.push([later(0.3), "\r\n"]);
    for (const [seconds, line] of output) events.push([later(seconds), line]);
    if (text !== "exit") events.push([later(0.1), recorded]);
  }
  return { recording: { columns: 88, rows: 20, events }, commands, length: now };
})();

/** What another person sees in a larger window: a program that draws the whole screen. */
export const watched = (() => {
  const columns = 118;
  const rows = 30;
  const heads = ["PID", "USER", "%CPU", "%MEM", "TIME+", "COMMAND"];
  const widths = [8, 11, 7, 7, 11];
  const row = (cells: readonly string[]) =>
    cells.map((cell, index) => cell.padEnd(widths[index] ?? 0)).join("");
  const processes = [
    ["40118", "postgres", "98.3", "4.1", "12:04.51", "postgres: vacuum worker tracking"],
    ["1184", "postgres", "12.7", "38.2", "802:11.09", "/usr/lib/postgresql/18/bin/postgres"],
    ["40211", "postgres", "9.4", "2.2", "0:41.17", "postgres: tracking_app tracking 10.20.0.31"],
    ["40215", "postgres", "7.9", "2.1", "0:38.80", "postgres: tracking_app tracking 10.20.0.32"],
    ["1190", "postgres", "3.1", "0.4", "96:20.44", "postgres: walwriter"],
    ["1189", "postgres", "1.8", "31.0", "71:02.13", "postgres: checkpointer"],
    ["40402", "mei", "0.7", "0.0", "0:01.92", "top"],
    ["611", "root", "0.3", "0.1", "14:31.70", "/usr/lib/systemd/systemd-journald"],
    ["702", "root", "0.3", "0.1", "9:12.28", "/usr/sbin/sshd -D"],
  ];
  const text = [
    "\u001B[?1049h\u001B[H\u001B[?25l",
    "top - 11:26:08 up 41 days,  7:14,  2 users,  load average: 2.81, 2.44, 1.97\r\n",
    "Tasks: 214 total,   2 running, 212 sleeping,   0 stopped,   0 zombie\r\n",
    `%Cpu(s): ${bold}17.4${plain} us,  ${bold}2.2${plain} sy, ${bold}78.1${plain} id,  ${bold}2.0${plain} wa\r\n`,
    `GiB Mem :  ${bold}125.8${plain} total,  ${bold}  6.3${plain} free,  ${bold} 44.1${plain} used,  ${bold} 75.4${plain} cache\r\n\r\n`,
    `\u001B[7m${row(heads).padEnd(columns)}${plain}\r\n`,
    ...processes.map((cells, index) => `${index === 0 ? bold : ""}${row(cells)}${plain}\r\n`),
  ].join("");
  return { size: { columns, rows }, text };
})();

/** What lies in a folder of a machine. */
export const directories: readonly {
  readonly id: string;
  readonly name: string;
  readonly parent?: string;
}[] = [
  { id: "etc", name: "etc" },
  { id: "etc/postgresql", name: "postgresql", parent: "etc" },
  { id: "etc/systemd", name: "systemd", parent: "etc" },
  { id: "home", name: "home" },
  { id: "home/ines", name: "ines", parent: "home" },
  { id: "var", name: "var" },
  { id: "var/backups", name: "backups", parent: "var" },
  { id: "var/lib", name: "lib", parent: "var" },
  { id: "var/log", name: "log", parent: "var" },
];

export interface StoredFile {
  readonly id: string;
  readonly name: string;
  readonly size: number;
  readonly changed: string;
  readonly owner: string;
}

export const files: readonly StoredFile[] = [
  {
    id: "1",
    name: "tracking-2026-03-12.dump.zst",
    size: 41.2e9,
    changed: ago(minutes(504)),
    owner: "postgres",
  },
  {
    id: "2",
    name: "tracking-2026-03-11.dump.zst",
    size: 41.1e9,
    changed: ago(minutes(1944)),
    owner: "postgres",
  },
  {
    id: "3",
    name: "tracking-2026-03-10.dump.zst",
    size: 40.9e9,
    changed: ago(minutes(3384)),
    owner: "postgres",
  },
  { id: "4", name: "restore-test.log", size: 184_220, changed: ago(minutes(5030)), owner: "ines" },
  { id: "5", name: "说明-恢复步骤.txt", size: 2311, changed: ago(minutes(88_000)), owner: "ines" },
];
