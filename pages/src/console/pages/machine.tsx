import {
  Amount,
  Button,
  Callout,
  Code,
  EmptyState,
  FactList,
  Grid,
  IdentityGroup,
  Inline,
  LineChart,
  type LineChartProps,
  Meter,
  Page,
  Section,
  SegmentedControl,
  Split,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Tag,
  Time,
} from "@openlinkos/livery";
import { useMemo } from "react";
import { monitorStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import type { Monitor } from "../data/monitors.ts";
import type { Person } from "../data/people.ts";
import { machineWords } from "../words/machine.ts";
import { sharedWords } from "../words/shared.ts";
import { type MachineAction, MachineFrame } from "./machine-frame.tsx";

type Points = LineChartProps["series"][number]["points"];

export interface MachineCourses {
  readonly cpu: Points;
  readonly memory: Points;
  readonly received: Points;
  readonly sent: Points;
}

export interface MachinePageProps {
  readonly id: string;
  /** `null` while it is on its way. */
  readonly machine: Machine | null;
  readonly courses?: MachineCourses;
  readonly monitors: readonly Monitor[];
  readonly people: readonly Person[];
  readonly onPeriodChange: (period: string) => void;
  readonly onAct: (action: MachineAction) => void;
}

export function MachinePage(props: MachinePageProps) {
  const { id, machine, courses, monitors, people, onPeriodChange, onAct } = props;
  const words = useWords(machineWords);
  const shared = useWords(sharedWords);
  const busy = machine === null;
  const offline = machine?.condition === "offline";
  const columns = useMemo(
    (): readonly TableColumn<Monitor>[] => [
      { id: "name", label: words.name, cell: ({ name }) => name },
      {
        id: "condition",
        label: words.condition,
        cell: ({ condition }) => (
          <StatusBadge status={monitorStatus[condition]} label={shared.monitor[condition]} />
        ),
      },
      {
        id: "response",
        label: words.response,
        kind: "number",
        cell: ({ response }) => response !== null && <Amount value={response} unit="ms" />,
      },
      {
        id: "checked",
        label: words.checked,
        cell: ({ checked }) => checked && <Time at={checked} />,
      },
    ],
    [words, shared],
  );
  const chart = { busy, stale: offline };
  return (
    <MachineFrame id={id} machine={machine} tab="overview" onAct={onAct}>
      {offline && (
        <Callout
          status="danger"
          title={words.offlineTitle}
          actions={<Button href="/alerts/a-4101">{words.toAlert}</Button>}
        >
          {words.offlineText}
        </Callout>
      )}
      <Split
        gap="section"
        side={
          <Stack gap="section">
            <Section title={words.about}>
              <FactList
                busy={busy}
                items={[
                  {
                    id: "address",
                    label: words.address,
                    value: machine && <Code copy>{machine.address}</Code>,
                  },
                  { id: "region", label: words.region, value: machine?.region },
                  { id: "group", label: words.group, value: machine?.group },
                  { id: "system", label: words.system, value: machine?.system },
                  {
                    id: "agent",
                    label: words.agent,
                    value: machine && <Code>{machine.agent}</Code>,
                  },
                  {
                    id: "started",
                    label: words.started,
                    value:
                      machine &&
                      (machine.started ? (
                        <Time at={machine.started} format="exact" />
                      ) : (
                        words.notKnown
                      )),
                  },
                  {
                    id: "tags",
                    label: words.tags,
                    value: machine && (
                      <Inline gap="tight">
                        {machine.tags.map((tag) => (
                          <Tag key={tag} label={tag} />
                        ))}
                      </Inline>
                    ),
                  },
                ]}
              />
            </Section>
            <Section title={words.access}>
              <IdentityGroup
                label={words.accessLabel}
                items={people.map(({ id, name }) => ({ id, label: name }))}
                count={people.length + 14}
              />
            </Section>
          </Stack>
        }
      >
        <Stack gap="section">
          <Section
            title={words.load}
            actions={
              <SegmentedControl
                label={words.period}
                defaultValue="PT6H"
                onValueChange={onPeriodChange}
                items={(["PT1H", "PT6H", "PT24H", "P7D"] as const).map((length) => ({
                  id: length,
                  label: words.periods[length],
                }))}
              />
            }
          >
            <Grid columns="2">
              <Section title={words.processor}>
                <LineChart
                  {...chart}
                  label={words.processor}
                  measure="percent"
                  min={0}
                  max={100}
                  series={[{ id: "cpu", label: words.processor, points: courses?.cpu ?? [] }]}
                  limits={[{ id: "alert", label: words.alertAt, value: 90, status: "warning" }]}
                  description={words.cpuSentence}
                />
              </Section>
              <Section title={words.memory}>
                <LineChart
                  {...chart}
                  label={words.memory}
                  measure="bytes"
                  min={0}
                  max={machine?.memory.total}
                  series={[{ id: "memory", label: words.memory, points: courses?.memory ?? [] }]}
                  description={words.memorySentence}
                />
              </Section>
            </Grid>
            <Section title={words.network}>
              <LineChart
                {...chart}
                label={words.network}
                measure="bytes"
                figures="amounts"
                series={[
                  { id: "received", label: words.received, points: courses?.received ?? [] },
                  { id: "sent", label: words.sent, points: courses?.sent ?? [] },
                ]}
                description={words.networkSentence}
              />
            </Section>
            <Meter
              label={words.disk}
              measure="bytes"
              value={machine?.disk.used ?? null}
              max={machine?.disk.total}
              status={
                machine?.disk.used && machine.disk.used / machine.disk.total > 0.8
                  ? "warning"
                  : undefined
              }
              busy={busy}
              stale={offline}
            />
          </Section>
          <Section title={words.monitors}>
            <Table
              label={words.monitors}
              rows={monitors}
              columns={columns}
              rowHref={({ id }) => `/monitors/${id}`}
              busy={busy}
              empty={words.monitorsNone}
            />
          </Section>
        </Stack>
      </Split>
    </MachineFrame>
  );
}

/** At the address of a machine that is not there, or not any more. */
export function MachineMissingPage() {
  const words = useWords(machineWords);
  return (
    <Page>
      <EmptyState
        reason="not-found"
        title={words.missingTitle}
        description={words.missingText}
        actions={
          <>
            <Button href="/machines">{words.toMachines}</Button>
            <Button href="/audit" emphasis="quiet">
              {words.toAudit}
            </Button>
          </>
        }
      />
    </Page>
  );
}
