import {
  Amount,
  BarChart,
  Button,
  Callout,
  Card,
  Collapsible,
  ConfirmDialog,
  Field,
  Form,
  Grid,
  Inline,
  LineChart,
  LiveIndicator,
  Meter,
  NavList,
  SegmentedControl,
  Skeleton,
  Sparkline,
  Stack,
  Stat,
  StatusBadge,
  StatusStrip,
  Table,
  type TableProps,
  Tabs,
  Tag,
  TextInput,
  Timeline,
} from "@openlinkos/livery";
import type { Moment } from "@openlinkos/livery-spec";
import { type ComponentType, useRef, useState } from "react";
import { copy, useWords } from "../words.ts";

/** One moment to look at. `round` counts how often it was asked for. */
interface Shown {
  /** What the button does. */
  readonly replay?: string;
  /** What to do and to look at. */
  readonly look: string;
  readonly Show: ComponentType<{ readonly round: number }>;
}

const words = copy(
  {
    regions: { fra: "Frankfurt", sin: "Singapore", vir: "Virginia" },
    columns: ["Name", "Region", "Load"],
    happened: ["Restarted", "Moved to Frankfurt", "Backed up", "Deployed v2.4", "Added"],
    refused: "The server cannot be reached. Try again.",
    save: "Save",
    name: "Name",
    full: "The disk is nearly full",
    left: "db-primary has 4 GB left.",
    up: "Up for 41 days.",
    machines: "Machines",
    requests: "Requests",
    errors: "Errors",
    alerts: "Alerts",
    now: "Now",
    lastHour: "Last hour",
    byLoad: "Machines by load",
    disk: "Disk",
    load: "Load",
    details: "Details",
    about:
      "Kernel 6.8, 8 cores, 32 GB of memory. The last backup was at 04:00 and took two minutes.",
    below: "Below",
    room: "It makes room.",
    range: "Range",
    ranges: ["Hour", "Day", "Whole month"],
    machine: "A machine",
    tabs: ["Overview", "Log", "Settings"],
    quiet: "Nothing in the last hour.",
    in: "In Frankfurt.",
    product: "Product",
    entries: ["Machines", "Networks", "Alerts"],
    states: ["Up", "Slow", "Down"],
    response: "Response time",
    backups: "Backups",
    deploy: "Deploy",
    restart: "Restart",
    remove: "Delete",
    backup: "Up for 41 days. The last backup was at 04:00.",
    checks: "Checks",
    ask: "Delete api-gateway?",
    lost: "Its records are gone for good.",
    removeMachine: "Delete machine",
  },
  {
    regions: { fra: "法兰克福", sin: "新加坡", vir: "弗吉尼亚" },
    columns: ["名称", "地区", "负载"],
    happened: ["已重启", "迁到法兰克福", "已备份", "部署了 v2.4", "已添加"],
    refused: "连不上服务器，请再试一次。",
    save: "保存",
    name: "名称",
    full: "磁盘快满了",
    left: "db-primary 只剩 4 GB。",
    up: "已运行 41 天。",
    machines: "机器",
    requests: "请求",
    errors: "错误",
    alerts: "告警",
    now: "现在",
    lastHour: "最近一小时",
    byLoad: "按负载排列的机器",
    disk: "磁盘",
    load: "负载",
    details: "详细信息",
    about: "内核 6.8，8 核，32 GB 内存。上次备份在 04:00，用了两分钟。",
    below: "下面的内容",
    room: "它会让出位置。",
    range: "时间范围",
    ranges: ["小时", "天", "整月"],
    machine: "一台机器",
    tabs: ["概览", "日志", "设置"],
    quiet: "最近一小时没有内容。",
    in: "在法兰克福。",
    product: "产品",
    entries: ["机器", "网络", "告警"],
    states: ["正常", "变慢", "中断"],
    response: "响应时间",
    backups: "备份",
    deploy: "部署",
    restart: "重启",
    remove: "删除",
    backup: "已运行 41 天。上次备份在 04:00。",
    checks: "检查",
    ask: "删除 api-gateway？",
    lost: "它的记录会一并删除，无法找回。",
    removeMachine: "删除机器",
  },
);

const hour = 3_600_000;
const start = Date.parse("2026-03-01T00:00:00Z");
const at = (hours: number) => new Date(start + hours * hour).toISOString();
const wave = (index: number, lift = 0) =>
  Math.round(420 + lift + 60 * Math.sin(index / 4) + 24 * Math.sin(index * 1.7));
const course = (from: number, lift = 0) =>
  Array.from({ length: 48 }, (_, index) => ({
    at: at((from + index) / 4),
    value: wave(from + index, lift),
  }));

export const machines = [
  { id: "api", name: "api-gateway", region: "fra", load: 42 },
  { id: "db", name: "db-primary", region: "sin", load: 81 },
  { id: "mail", name: "mail-relay", region: "fra", load: 7 },
  { id: "web", name: "web-01", region: "vir", load: 63 },
  { id: "cron", name: "cron-runner", region: "sin", load: 18 },
] as const;
export type Machine = (typeof machines)[number];

/** The machines, and the columns of their table. */
export function useMachines(): Required<Pick<TableProps<Machine>, "rows" | "columns">> {
  const { columns, regions } = useWords(words);
  const [name = "", region = "", load = ""] = columns;
  return {
    rows: machines,
    columns: [
      { id: "name", label: name, cell: ({ name }) => name },
      { id: "region", label: region, cell: ({ region }) => regions[region] },
      { id: "load", label: load, kind: "number", cell: ({ load }) => load },
    ],
  };
}

const choose = <Value,>(values: readonly Value[], round: number): Value =>
  values[round % values.length] as Value;

const fails = () => new Promise<void>((_, reject) => setTimeout(reject, 400, new Error("refused")));

function Sends({ round, outcome }: { readonly round: number; readonly outcome: "well" | "badly" }) {
  const [error, setError] = useState<string>();
  const say = useWords(words);
  return (
    <Form
      key={round}
      {...(error === undefined ? {} : { error })}
      onSubmit={() =>
        new Promise<void>((resolve) => {
          setError(undefined);
          setTimeout(() => {
            if (outcome === "badly") setError(say.refused);
            resolve();
          }, 400);
        })
      }
      actions={
        <Button submit intent="primary">
          {say.save}
        </Button>
      }
    >
      <Field label={say.name}>
        <TextInput name="name" defaultValue="api-gateway" />
      </Field>
    </Form>
  );
}

export const shown: Readonly<Record<Moment, Shown>> = {
  enter: {
    replay: "Show the notice, or take it away",
    look: "What stands below makes room.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          {round % 2 === 1 && (
            <Callout status="warning" title={say.full}>
              {say.left}
            </Callout>
          )}
          <Card title="db-primary">{say.up}</Card>
        </Stack>
      );
    },
  },
  follow: {
    replay: "Show it again",
    look: "Each waits for the one before it.",
    Show: ({ round }) => {
      const say = useWords(words);
      const table = useMachines();
      return (
        <Stack key={round}>
          <Grid columns={4}>
            <Stat label={say.machines} value={1204} reference={say.now} />
            <Stat label={say.requests} value={48_210} reference={say.lastHour} />
            <Stat label={say.errors} value={3} reference={say.lastHour} />
            <Stat label={say.alerts} value={0} reference={say.now} />
          </Grid>
          <Table label={say.machines} {...table} />
        </Stack>
      );
    },
  },
  exit: {
    replay: "Take one away, or put all back",
    look: "It is gone at once for the keyboard and a screen reader.",
    Show: ({ round }) => (
      <Inline>
        {machines.slice(round % (machines.length + 1)).map(({ id, name }) => (
          <Tag key={id} label={name} />
        ))}
      </Inline>
    ),
  },
  arrive: {
    replay: "Add one",
    look: "What is new is pointed out for a while.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Timeline
          items={Array.from({ length: 3 + round }, (_, index) => ({
            id: `event-${index}`,
            label: say.happened[index % say.happened.length] ?? "",
            at: at(index),
          })).reverse()}
        />
      );
    },
  },
  reorder: {
    replay: "Sort it another way",
    look: "Every row goes from where it stood.",
    Show: ({ round }) => {
      const say = useWords(words);
      const table = useMachines();
      return (
        <Table
          label={say.byLoad}
          columns={table.columns}
          rows={[...machines].sort((one, other) =>
            round % 2 ? other.load - one.load : one.name.localeCompare(other.name),
          )}
        />
      );
    },
  },
  resize: {
    replay: "Give other figures",
    look: "The bars go to their new lengths.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <Meter label={say.disk} value={choose([24, 58, 91], round)} />
          <BarChart
            label={say.load}
            items={machines.map(({ id, name, load }) => ({
              id,
              label: name,
              value: round % 2 ? 100 - load : load,
            }))}
          />
        </Stack>
      );
    },
  },
  open: {
    replay: "Open or close it",
    look: "Only here does a height move.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <Collapsible label={say.details} open={round % 2 === 1} onOpenChange={() => {}}>
            {say.about}
          </Collapsible>
          <Card title={say.below}>{say.room}</Card>
        </Stack>
      );
    },
  },
  select: {
    replay: "Choose the next one",
    look: "The mark goes from the one to the other.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <SegmentedControl
            label={say.range}
            value={choose(["hour", "day", "month"], round)}
            items={[
              { id: "hour", label: say.ranges[0] ?? "" },
              { id: "day", label: say.ranges[1] ?? "" },
              { id: "month", label: say.ranges[2] ?? "" },
            ]}
          />
          <Tabs
            label={say.machine}
            value={choose(["overview", "logs", "settings"], round)}
            items={[
              { id: "overview", label: say.tabs[0] ?? "", children: say.up },
              { id: "logs", label: say.tabs[1] ?? "", children: say.quiet },
              { id: "settings", label: say.tabs[2] ?? "", children: say.in },
            ]}
          />
          <NavList
            label={say.product}
            current={choose(["machines", "alerts", "networks"], round)}
            items={[
              { id: "machines", label: say.entries[0] ?? "", href: "/motion" },
              { id: "networks", label: say.entries[1] ?? "", href: "/motion" },
              { id: "alerts", label: say.entries[2] ?? "", href: "/motion" },
            ]}
          />
        </Stack>
      );
    },
  },
  change: {
    replay: "Change what they say",
    look: "Look at the status, and at the shape of the line.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <StatusBadge
            status={choose(["success", "warning", "danger"] as const, round)}
            label={choose(say.states, round)}
          />
          <LineChart
            label={say.response}
            unit="ms"
            max={700}
            series={[{ id: "fra", label: say.regions.fra, points: course(0, round % 2 ? 120 : 0) }]}
          />
        </Stack>
      );
    },
  },
  count: {
    replay: "Give another figure",
    look: "The text is the new one from the first moment. The digits are drawn over it.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Grid columns={3}>
          <Stat
            label={say.requests}
            value={choose([48_199, 48_240, 51_007], round)}
            reference={say.lastHour}
          />
          <Stat label={say.errors} value={choose([12, 9, 104], round)} reference={say.lastHour} />
          <Card title={say.backups}>
            <Amount value={choose([41.2e9, 47.3e9, 9.8e9], round)} measure="bytes" />
          </Card>
        </Grid>
      );
    },
  },
  hover: {
    look: "Point at them. A style knows where in the part the pointer is.",
    Show: () => {
      const say = useWords(words);
      return (
        <Stack>
          <Inline>
            <Button intent="primary">{say.deploy}</Button>
            <Button>{say.restart}</Button>
          </Inline>
          <Card title="api-gateway" href="/motion">
            {say.in}
          </Card>
        </Stack>
      );
    },
  },
  press: {
    look: "Press as briefly as you can. It still shows.",
    Show: () => {
      const say = useWords(words);
      return (
        <Inline>
          <Button intent="primary">{say.deploy}</Button>
          <Button>{say.restart}</Button>
          <Button intent="danger">{say.remove}</Button>
        </Inline>
      );
    },
  },
  focus: {
    replay: "Give it the focus",
    look: "Or come to it with Tab.",
    Show: ({ round }) => {
      const say = useWords(words);
      const button = useRef<HTMLButtonElement>(null);
      const last = useRef(round);
      if (last.current !== round) {
        last.current = round;
        requestAnimationFrame(() => button.current?.focus({ focusVisible: true } as FocusOptions));
      }
      return <Button ref={button}>{say.restart}</Button>;
    },
  },
  load: {
    replay: "Load, or have it loaded",
    look: "What is there takes the place of what stood for it.",
    Show: ({ round }) => {
      const say = useWords(words);
      const table = useMachines();
      return (
        <Stack>
          {round % 2 === 0 ? (
            <Skeleton label={say.machine} shape="cards" count={1} />
          ) : (
            <Card title="db-primary">{say.backup}</Card>
          )}
          <Inline>
            <Button busy={round % 2 === 0}>{say.restart}</Button>
          </Inline>
          <Table
            label={say.machines}
            rows={table.rows.slice(0, 2)}
            columns={table.columns}
            busy={round % 2 === 0}
          />
        </Stack>
      );
    },
  },
  live: {
    replay: "Let time go on",
    look: "The line moves on, and its last point beats.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <LiveIndicator />
          <Sparkline
            label={say.load}
            values={Array.from({ length: 30 }, (_, index) => wave(round + index))}
          />
          <LineChart
            label={say.response}
            unit="ms"
            max={600}
            series={[{ id: "fra", label: say.regions.fra, points: course(round * 2) }]}
          />
          <StatusStrip
            label={say.checks}
            items={Array.from({ length: 48 }, (_, index) => ({
              id: String(round + index),
              start: at(round + index),
              status: (round + index) % 17 === 0 ? ("danger" as const) : ("success" as const),
            }))}
          />
        </Stack>
      );
    },
  },
  stale: {
    replay: "Lose or find the connection",
    look: "What may be out of date stops moving.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <LiveIndicator stale={round % 2 === 1} since={at(3)} />
          <Stat
            label={say.requests}
            value={48_210}
            reference={say.lastHour}
            stale={round % 2 === 1}
          />
        </Stack>
      );
    },
  },
  attention: {
    replay: "Show it again",
    look: "A few beats, and then rest.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <Inline>
            <StatusBadge
              status={round % 2 ? "danger" : "success"}
              label={choose([say.states[0] ?? "", say.states[2] ?? ""], round)}
            />
          </Inline>
          <Stat
            label={say.errors}
            value={round % 2 ? 412 : 3}
            reference={say.lastHour}
            status={round % 2 ? "danger" : "neutral"}
          />
        </Stack>
      );
    },
  },
  success: {
    replay: "Begin again",
    look: "Press “Save” and wait for the answer.",
    Show: ({ round }) => <Sends round={round} outcome="well" />,
  },
  failure: {
    replay: "Begin again",
    look: "Press “Save”, or delete the machine. Neither will work.",
    Show: ({ round }) => {
      const say = useWords(words);
      return (
        <Stack>
          <Sends round={round} outcome="badly" />
          <Inline>
            <ConfirmDialog
              title={say.ask}
              description={say.lost}
              action={say.removeMachine}
              trigger={<Button intent="danger">{say.remove}</Button>}
              onConfirm={fails}
            />
          </Inline>
        </Stack>
      );
    },
  },
};
