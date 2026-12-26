import {
  Amount,
  BarChart,
  Button,
  Card,
  Grid,
  Identity,
  Link,
  LiveIndicator,
  Page,
  PageHeader,
  Progress,
  Section,
  Split,
  Stat,
  StatusBadge,
  StatusStrip,
  Table,
  type TableColumn,
  Time,
  Timeline,
} from "@openlinkos/livery";
import { useMemo } from "react";
import { monitorStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Alert, alertDays, alertTeams } from "../data/alerts.ts";
import type { MonitorEntry } from "../data/monitors.ts";
import type { Service } from "../data/services.ts";
import { useHappenings } from "../happenings.tsx";
import { overviewWords } from "../words/overview.ts";
import { sharedWords } from "../words/shared.ts";

export interface OverviewPageProps {
  readonly figures: {
    readonly alerts: number | null;
    readonly alertsBefore?: number;
    readonly offline: number | null;
    readonly machines: number | null;
    readonly response: number | null;
    readonly responseBefore?: number;
    readonly responses?: readonly number[];
    readonly uptime: number | null;
  };
  readonly services: readonly Service[];
  readonly urgent: readonly Alert[];
  readonly alertDays: typeof alertDays;
  readonly alertTeams: typeof alertTeams;
  readonly entries: readonly MonitorEntry[];
  readonly busy?: boolean;
  /** The history of the alerts could not be loaded. The rest of the page is there. */
  readonly historyFailed?: boolean;
  readonly onReload: () => void;
}

export function OverviewPage(props: OverviewPageProps) {
  const { figures, services, urgent, alertDays, alertTeams, entries } = props;
  const { busy = false, historyFailed = false, onReload } = props;
  const words = useWords(overviewWords);
  const shared = useWords(sharedWords);
  const happenings = useHappenings(entries);

  const serviceColumns = useMemo(
    (): readonly TableColumn<Service>[] => [
      { id: "name", label: words.service, cell: ({ name }) => name },
      {
        id: "condition",
        label: words.condition,
        cell: ({ condition }) => (
          <StatusBadge status={monitorStatus[condition]} label={shared.monitor[condition]} />
        ),
      },
      {
        id: "history",
        label: words.history,
        cell: ({ name, history }) => (
          <StatusStrip
            label={words.historyOf(name)}
            items={history.map(({ id, start, condition }) => ({
              id,
              start,
              status: monitorStatus[condition],
            }))}
          />
        ),
      },
      {
        id: "uptime",
        label: words.uptime,
        kind: "number",
        cell: ({ uptime }) => <Amount value={uptime} measure="percent" />,
      },
    ],
    [words, shared],
  );
  const alertColumns = useMemo(
    (): readonly TableColumn<Alert>[] => [
      {
        id: "subject",
        label: words.alert,
        cell: ({ subject, reason }) => (
          <Identity
            kind="thing"
            icon="alert"
            label={subject}
            description={shared.alertReason[reason]}
          />
        ),
      },
      { id: "team", label: words.team, cell: ({ team }) => team },
      { id: "since", label: words.since, cell: ({ since }) => <Time at={since} /> },
    ],
    [words, shared],
  );

  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={
            figures.machines !== null &&
            words.facts(figures.machines - (figures.offline ?? 0), figures.machines)
          }
          actions={<LiveIndicator busy={busy} />}
        />
      }
    >
      <Grid columns="4">
        <Stat
          label={words.openAlerts}
          value={figures.alerts}
          previous={figures.alertsBefore}
          reference={words.yesterday}
          href="/alerts"
          busy={busy}
        />
        <Stat
          label={words.offline}
          value={figures.offline}
          reference={figures.machines === null ? words.ofAll : words.ofMachines(figures.machines)}
          status={figures.offline ? "warning" : undefined}
          href="/machines"
          busy={busy}
        />
        <Stat
          label={words.response}
          value={figures.response}
          unit="ms"
          previous={figures.responseBefore}
          reference={words.lastDay}
          trend={figures.responses}
          busy={busy}
        />
        <Stat
          label={words.uptime}
          value={figures.uptime}
          measure="percent"
          reference={words.lastMonth}
          busy={busy}
        />
      </Grid>
      <Split
        gap="section"
        side={
          <Section title={words.happened}>
            <Timeline
              items={historyFailed ? [] : happenings}
              busy={busy}
              empty={words.happenedNone}
              error={historyFailed ? words.happenedError : undefined}
              onRetry={onReload}
            />
          </Section>
        }
      >
        <Section
          title={words.urgent}
          description={words.urgentText}
          actions={<Link href="/alerts">{words.allAlerts}</Link>}
        >
          <Table
            label={words.urgent}
            rows={urgent}
            columns={alertColumns}
            rowHref={({ id }) => `/alerts/${id}`}
            busy={busy}
          />
        </Section>
      </Split>
      <Section title={words.services} description={words.servicesText}>
        <Table label={words.services} rows={services} columns={serviceColumns} busy={busy} />
      </Section>
      <Split
        gap="section"
        side={
          <Section title={words.alertsByTeam}>
            <BarChart
              label={words.alertsByTeam}
              items={alertTeams.map(({ team, open }) => ({
                id: team,
                label: team,
                value: open,
                href: `/alerts?state=open&team=${encodeURIComponent(team)}`,
              }))}
              busy={busy}
            />
          </Section>
        }
      >
        <Section title={words.alertsByDay}>
          <BarChart
            label={words.alertsByDay}
            axis="time"
            series={[
              { id: "severe", label: words.severe, status: "danger" },
              { id: "other", label: words.other, status: "neutral" },
            ]}
            items={
              historyFailed
                ? []
                : alertDays.map((day) => ({ ...day, href: `/alerts?day=${day.start}` }))
            }
            description={words.alertsSentence}
            busy={busy}
            error={historyFailed ? words.alertsError : undefined}
            onRetry={onReload}
          />
        </Section>
      </Split>
      {!busy && (
        <Section title={words.running} actions={<Link href="/runs/2140">{words.runLink}</Link>}>
          <Progress label={words.run} value={27} max={48} description={words.runStep(27, 48)} />
        </Section>
      )}
    </Page>
  );
}

/** What a new workspace shows until there is something to look at. */
export function WelcomePage({
  done,
}: {
  readonly done: readonly ("machine" | "monitor" | "team")[];
}) {
  const words = useWords(overviewWords);
  const steps = [
    ["machine", "machine", words.addMachine, words.addMachineText, "/machines"],
    ["monitor", "monitor", words.addMonitor, words.addMonitorText, "/monitors/new"],
    ["team", "people", words.invite, words.inviteText, "/team"],
  ] as const;
  return (
    <Page header={<PageHeader title={words.title} description={words.welcome} />}>
      <Grid>
        {steps.map(([id, icon, title, text, href]) => (
          <Card
            key={id}
            icon={icon}
            title={title}
            status={done.includes(id) ? "success" : "neutral"}
            statusLabel={done.includes(id) ? words.finished : words.toDo}
            actions={!done.includes(id) && <Button href={href}>{words.start}</Button>}
          >
            {text}
          </Card>
        ))}
      </Grid>
    </Page>
  );
}
