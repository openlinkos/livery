import { type ComponentType, type ReactNode, useRef, useState } from "react";

// What the examples of the documentation get from the project around them: its data, and what happens
// when somebody presses something. Those that need nothing are not here.

type Shown = ComponentType<Readonly<Record<string, unknown>>>;
type Given = (props: { readonly Show: Shown }) => ReactNode;

const wait = (time = 900) => new Promise<void>((resolve) => setTimeout(resolve, time));
const nothing = () => {};
const machines = [
  ["api-gateway", "Frankfurt", "Ada", 34],
  ["db-primary", "Frankfurt", "Lin", 71],
  ["edge-sg", "Singapore", null, 12],
  ["web-1", "Virginia", "Zoé", 48],
].map(([name, region, owner, cpu]) => ({ id: name, name, region, owner, cpu }));

const day = Date.parse("2026-03-01T00:00:00Z");
/** One value for each half hour of a day. */
const points = (at: (index: number) => number | null) =>
  Array.from({ length: 49 }, (_, index) => ({
    at: new Date(day + index * 1_800_000).toISOString(),
    value: at(index),
  }));
const wave = (index: number, size: number) =>
  Math.round(size * (Math.sin(index / 4.2) + 0.4 * Math.sin(index * 1.7)));

/** The text of an asciicast file. */
const session = [
  { version: 3, term: { cols: 72, rows: 10 } },
  [0.4, "o", "db-primary $ "],
  [3.8, "o", "df -h /var/lib/postgresql\r\n"],
  [0.3, "o", "Filesystem      Size  Used Avail Use% Mounted on\r\n"],
  [0, "o", "/dev/nvme1n1    894G  861G   33G  97% /var/lib/postgresql\r\ndb-primary $ "],
  [57.3, "o", "sudo systemctl restart postgresql\r\n"],
  [6, "o", "db-primary $ "],
]
  .map((line) => JSON.stringify(line))
  .join("\n");

/** For what is the same every time. */
const always =
  (props: Readonly<Record<string, unknown>>): Given =>
  ({ Show }) => <Show {...props} />;

export const given: Readonly<Record<string, Given>> = {
  "bulk-bar-1": always({
    machines,
    total: 12,
    allIds: [
      ...machines.map(({ id }) => id),
      ...Array.from({ length: 8 }, (_, one) => `web-${one + 2}`),
    ],
    restart: nothing,
    remove: nothing,
  }),
  "bulk-bar-3": always({ count: 2 }),
  "button-2": always({ name: "api-gateway", restart: () => wait(1800) }),
  "checkbox-3": always({ machines }),
  "code-3": always({ version: "2.4.1" }),
  "command-palette-1": always({ onRestart: nothing }),
  "copy-button-3": always({ item: "db-primary" }),
  "date-time-input-1": function Starts({ Show }) {
    const [at, change] = useState<string>();
    return <Show at={at} change={change} />;
  },
  "diff-1": always({
    running: "services:\n  api:\n    image: api:2.3.9\n    replicas: 2\n    memory: 512M\n",
    proposed: "services:\n  api:\n    image: api:2.4.1\n    replicas: 3\n    memory: 512M\n",
    apply: nothing,
  }),
  "diff-3": always({
    files: [
      {
        path: "server/limits.ts",
        patch: [
          "--- a/server/limits.ts",
          "+++ b/server/limits.ts",
          "@@ -12,3 +12,3 @@ export interface Limits {",
          "   readonly machines: number;",
          "-  readonly retention: 30;",
          "+  readonly retention: number;",
          " }",
          "@@ -64,3 +64,4 @@ export function limitsOf(team: Team): Limits {",
          "   return {",
          "     machines: 500,",
          "+    retention: 365,",
          "   };",
          "",
        ].join("\n"),
      },
      {
        path: "server/plans.ts",
        patch: [
          "--- /dev/null",
          "+++ b/server/plans.ts",
          "@@ -0,0 +1,2 @@",
          '+export type Plan = "free" | "team";',
          '+export const plans: readonly Plan[] = ["free", "team"];',
          "",
        ].join("\n"),
      },
    ],
  }),
  "empty-state-3": always({ load: () => wait(1800) }),
  "filter-bar-1": always({ machines }),
  "line-chart-2": always({
    points: points((index) =>
      index >= 24 && index <= 25
        ? null
        : 240 + wave(index, 40) + (index > 20 && index < 30 ? 260 : 0),
    ),
  }),
  "line-chart-3": always({
    passed: points((index) => 420 + wave(index, 90)),
    failed: points((index) => Math.max(0, 24 + wave(index, 22))),
  }),
  "live-indicator-1": function Connection({ Show }) {
    const [connecting, setConnecting] = useState(false);
    const [connected, setConnected] = useState(false);
    return (
      <Show
        connected={connected}
        connecting={connecting}
        lastData="2026-05-04T08:00:00Z"
        connect={() => {
          setConnecting(true);
          void wait().then(() => {
            setConnecting(false);
            setConnected(true);
          });
        }}
      />
    );
  },
  "log-viewer-1": always({ service: "api" }),
  "log-viewer-4": function History({ Show }) {
    const [count, setCount] = useState(4);
    const [fetching, setFetching] = useState(false);
    return (
      <Show
        lines={Array.from({ length: count }, (_, one) => ({
          id: String(count - one),
          text: `backup ${200 - count + one}: ${41 + ((count - one) % 5)} files, no errors`,
        }))}
        hasEarlier={count < 24}
        fetching={fetching}
        fetchEarlier={() => {
          setFetching(true);
          void wait().then(() => {
            setFetching(false);
            setCount(count + 10);
          });
        }}
      />
    );
  },
  "log-viewer-5": always({
    entries: ["Listening on 8080", "Connected to db-primary", "GET /health 200"].map(
      (text, index) => ({ offset: index * 64, text }),
    ),
  }),
  "pagination-1": always({ total: 312 }),
  "pagination-3": function Events({ Show }) {
    const [count, setCount] = useState(50);
    const [fetching, setFetching] = useState(false);
    return (
      <Show
        events={Array.from({ length: count }, (_, id) => ({ id: String(id) }))}
        hasMore={count < 200}
        fetching={fetching}
        fetchMore={() => {
          setFetching(true);
          void wait().then(() => {
            setFetching(false);
            setCount(count + 50);
          });
        }}
      />
    );
  },
  "save-bar-1": function Names({ Show }) {
    const [saved, setSaved] = useState("api-gateway");
    return (
      <Show key={saved} saved={saved} save={(name: string) => wait().then(() => setSaved(name))} />
    );
  },
  "skeleton-1": always({ names: undefined }),
  "stack-2": always({ alerts: 3 }),
  "status-badge-1": always({ state: "up" }),
  "table-1": always({ machines }),
  "table-2": always({
    keys: [
      { id: "1", label: "Deploy", created: "4 May" },
      { id: "2", label: "Read-only", created: "12 March" },
    ],
  }),
  "table-3": function SignIns({ Show }) {
    const [sort, onSortChange] = useState<unknown>(null);
    return (
      <Show
        signIns={[
          { id: "1", person: "Ada", moment: "4 May, 08:12" },
          { id: "2", person: "Lin", moment: "3 May, 22:40" },
        ]}
        sort={sort}
        fetching={false}
        onSortChange={onSortChange}
        reload={nothing}
      />
    );
  },
  "table-4": always({
    checks: [
      { id: "1", name: "Certificate", service: "api", up: true },
      { id: "2", name: "Response", service: "api", up: false },
      { id: "3", name: "Certificate", service: "web", up: true },
    ],
  }),
  "table-5": always({
    runs: [
      {
        id: "3",
        version: "v2.14.1",
        machines: 12,
        lines: [
          { id: "1", text: "web-1: pulling registry.example.com/api:2.14.1" },
          { id: "2", text: "web-1: started, 200 in 41 ms" },
          { id: "3", text: "web-2: no answer on port 8080 after 30 s" },
        ],
      },
      {
        id: "2",
        version: "v2.14.0",
        machines: 12,
        lines: [{ id: "1", text: "12 machines answer, in 3 min 8 s" }],
      },
      { id: "1", version: "v2.13.2", machines: 11, lines: [] },
    ],
  }),
  // The first service has something wrong in it, and is open for that.
  "table-6": always({
    monitors: [
      { id: "shop", name: "Shop", up: false, group: null },
      { id: "shop-page", name: "Start page", up: true, group: "shop" },
      { id: "shop-pay", name: "Payment", up: false, group: "shop" },
      { id: "docs", name: "Documentation", up: true, group: null },
      { id: "docs-page", name: "Start page", up: true, group: "docs" },
      { id: "docs-search", name: "Search", up: true, group: "docs" },
    ],
  }),
  "terminal-1": always({ address: "wss://web-01.example.com/shell" }),
  // It repeats what is typed, as a program does.
  "terminal-3": function Shared({ Show }) {
    const [size] = useState({ columns: 100, rows: 8 });
    const give = useRef<(data: string) => void>(nothing);
    const connect = (write: (data: string) => void) => {
      give.current = write;
      write("db-primary $ uptime\r\n 02:14:09 up 41 days,  3 users,  load average: 0.31\r\n");
      write("db-primary $ ");
      return nothing;
    };
    return <Show size={size} onOutput={connect} onInput={(data: string) => give.current(data)} />;
  },
  "terminal-4": always({ file: session, from: 61.8 }),
  "time-range-input-1": function Traffic({ Show }) {
    const [range, change] = useState<unknown>(null);
    return <Show range={range} change={change} load={nothing} />;
  },
  "toasts-2": always({ archive: () => wait(500), restore: nothing }),
};
