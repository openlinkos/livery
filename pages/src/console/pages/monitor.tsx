import {
  Amount,
  BarChart,
  Breadcrumb,
  Button,
  Callout,
  Code,
  ConfirmDialog,
  FactList,
  Grid,
  IconButton,
  LineChart,
  type LineChartProps,
  Link,
  LiveIndicator,
  Menu,
  Page,
  PageHeader,
  Section,
  Split,
  Stack,
  Stat,
  StatusBadge,
  StatusStrip,
  Table,
  type TableColumn,
  Timeline,
  TimeRangeInput,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { monitorStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { CheckPlace, Interval, Monitor, MonitorEntry, requests } from "../data/monitors.ts";
import { useHappenings } from "../happenings.tsx";
import { monitorWords } from "../words/monitor.ts";
import { sharedWords } from "../words/shared.ts";

export interface MonitorPageProps {
  /** Known from the address, also before the monitor is loaded. */
  readonly id: string;
  /** `null` while it is on its way. */
  readonly monitor: Monitor | null;
  readonly figures: {
    readonly day: number | null;
    readonly month: number | null;
    readonly average: number | null;
    readonly averageBefore?: number;
    readonly slowest: number | null;
  };
  /** The last 90 days, or as many as there have been. */
  readonly days: readonly Interval[];
  readonly times: readonly {
    readonly id: string;
    readonly points: LineChartProps["series"][number]["points"];
  }[];
  readonly events?: readonly {
    readonly id: string;
    readonly at: string;
    readonly version: string;
  }[];
  /** While it was slow or did not answer. */
  readonly stretch?: {
    readonly kind: "slow" | "down";
    readonly start: string;
    readonly end?: string;
  };
  readonly requests: typeof requests;
  readonly entries: readonly MonitorEntry[];
  readonly places: readonly CheckPlace[];
  /** The response times could not be loaded. The rest of the page is there. */
  readonly timesFailed?: boolean;
  readonly onPeriodChange: (period: string | null) => void;
  readonly onReload: () => void;
  readonly onAct: (action: "check" | "pause" | "duplicate" | "delete") => void;
}

const placeNames: Readonly<Record<string, string>> = {
  fra: "Frankfurt",
  sin: "Singapore",
  iad: "Virginia",
};

export function MonitorPage(props: MonitorPageProps) {
  const { id, monitor, figures, days, times, events = [], stretch, requests, entries } = props;
  const { places, timesFailed = false, onPeriodChange, onReload, onAct } = props;
  const words = useWords(monitorWords);
  const shared = useWords(sharedWords);
  const happenings = useHappenings(entries);
  const [deleting, setDeleting] = useState(false);
  const busy = monitor === null;
  const down = monitor?.condition === "down";
  const isNew = monitor?.condition === "waiting";
  const columns = useMemo(
    (): readonly TableColumn<CheckPlace>[] => [
      { id: "region", label: words.place, cell: ({ region }) => region },
      {
        id: "condition",
        label: words.condition,
        cell: ({ condition }) => (
          <StatusBadge status={monitorStatus[condition]} label={shared.monitor[condition]} />
        ),
      },
      {
        id: "response",
        label: words.last,
        kind: "number",
        cell: ({ response }) => response !== null && <Amount value={response} unit="ms" />,
      },
    ],
    [words, shared],
  );
  return (
    <Page
      header={
        <PageHeader
          breadcrumb={
            <Breadcrumb items={[{ id: "monitors", label: words.monitors, href: "/monitors" }]} />
          }
          icon="monitor"
          title={monitor?.name ?? id}
          statusLabel={monitor ? shared.monitor[monitor.condition] : undefined}
          status={monitor ? monitorStatus[monitor.condition] : undefined}
          description={
            monitor && (
              <>
                {words.every} <Amount value={monitor.every} measure="seconds" />
                {words.from(places.length)}
              </>
            )
          }
          actions={
            <>
              <LiveIndicator busy={busy} />
              <TimeRangeInput
                label={words.period}
                defaultValue="PT24H"
                onValueChange={onPeriodChange}
              />
              <Menu
                trigger={<IconButton icon="more" label={words.more} emphasis="normal" />}
                items={[
                  {
                    id: "check",
                    label: words.check,
                    icon: "refresh",
                    onPress: () => onAct("check"),
                  },
                  { id: "pause", label: words.pause, icon: "pause", onPress: () => onAct("pause") },
                  {
                    id: "duplicate",
                    label: words.duplicate,
                    icon: "duplicate",
                    onPress: () => onAct("duplicate"),
                  },
                  {
                    id: "delete",
                    label: words.remove,
                    icon: "delete",
                    intent: "danger",
                    onPress: () => setDeleting(true),
                  },
                ]}
              />
              <Button icon="edit" href={`/monitors/${id}/edit`} disabled={busy}>
                {words.edit}
              </Button>
            </>
          }
        />
      }
    >
      {down && (
        <Callout
          status="danger"
          title={words.downTitle}
          actions={
            <>
              <Button href="/alerts/a-4102">{words.toAlert}</Button>
              <Button href="/machines/scan-sha-gateway" emphasis="quiet">
                {words.toMachine}
              </Button>
            </>
          }
        >
          {words.downText}
        </Callout>
      )}
      {isNew && (
        <Callout status="info" title={words.newTitle}>
          {words.newText}
        </Callout>
      )}
      <Grid columns="4">
        <Stat
          label={words.uptime}
          value={figures.day}
          measure="percent"
          reference={words.lastDay}
          busy={busy}
        />
        <Stat
          label={words.uptime}
          value={figures.month}
          measure="percent"
          reference={words.lastMonth}
          busy={busy}
        />
        <Stat
          label={words.average}
          value={figures.average}
          unit="ms"
          previous={figures.averageBefore}
          reference={words.dayBefore}
          busy={busy}
        />
        <Stat
          label={words.slowest}
          value={figures.slowest}
          unit="ms"
          reference={words.lastDay}
          busy={busy}
        />
      </Grid>
      <Section title={words.days} description={words.daysText}>
        <StatusStrip
          label={words.days}
          slots={90}
          items={days.map(({ id, start, condition }) => ({
            id,
            start,
            status: monitorStatus[condition],
          }))}
          busy={busy}
          empty={words.noneYet}
        />
      </Section>
      <Section title={words.response} description={words.responseText}>
        <LineChart
          label={words.response}
          unit="ms"
          min={0}
          series={times.map(({ id, points }) => ({ id, label: placeNames[id] ?? id, points }))}
          limits={[{ id: "alert", label: words.alertLimit, value: 1000, status: "warning" }]}
          events={events.map(({ id, at, version }) => ({ id, at, label: words.deployed(version) }))}
          stretches={
            stretch && [
              {
                id: "stretch",
                label: stretch.kind === "down" ? words.downStretch : words.slowStretch,
                start: stretch.start,
                ...(stretch.end && { end: stretch.end }),
                status: monitorStatus[stretch.kind],
              },
            ]
          }
          description={down ? words.downSentence : words.responseSentence}
          busy={busy}
          empty={words.responseNone}
          error={timesFailed ? words.responseError : undefined}
          onRetry={onReload}
        />
      </Section>
      <Section title={words.requests} description={words.requestsText}>
        <BarChart
          label={words.requests}
          axis="time"
          series={[
            { id: "answered", label: words.answered, status: "neutral" },
            { id: "refused", label: words.refused, status: "warning" },
            { id: "failed", label: words.failed, status: "danger" },
          ]}
          items={requests}
          description={words.requestsSentence}
          busy={busy}
          empty={words.responseNone}
        />
      </Section>
      <Split
        gap="section"
        side={
          <Stack gap="section">
            <Section title={words.places}>
              <Table label={words.places} rows={places} columns={columns} busy={busy} />
            </Section>
            <Section title={words.setUp}>
              <FactList
                busy={busy}
                items={[
                  {
                    id: "address",
                    label: words.address,
                    value: monitor && <Code copy>{monitor.target}</Code>,
                  },
                  {
                    id: "kind",
                    label: words.kind,
                    value: monitor && shared.monitorKind[monitor.kind],
                  },
                  {
                    id: "interval",
                    label: words.interval,
                    value: monitor && <Amount value={monitor.every} measure="seconds" />,
                  },
                  { id: "service", label: words.service, value: monitor?.service },
                  {
                    id: "tells",
                    label: words.tells,
                    value: monitor && <Link href="/channels">#on-call</Link>,
                  },
                ]}
              />
            </Section>
          </Stack>
        }
      >
        <Section title={words.happened}>
          <Timeline items={happenings} busy={busy} empty={words.happenedNone} />
        </Section>
      </Split>
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={shared.deleteMonitor.title(monitor?.name ?? id)}
        description={shared.deleteMonitor.text}
        action={shared.deleteMonitor.action}
        onConfirm={() => onAct("delete")}
      />
    </Page>
  );
}
