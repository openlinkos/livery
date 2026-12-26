import {
  Button,
  Dialog,
  DurationInput,
  EmptyState,
  FactList,
  Field,
  FilterBar,
  type FilterValue,
  Form,
  Identity,
  LineChart,
  type LineChartProps,
  Link,
  ListDetail,
  LiveIndicator,
  Page,
  PageHeader,
  Section,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Textarea,
  Time,
  Timeline,
  toast,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { alertStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Alert, alertEntries } from "../data/alerts.ts";
import { alertsWords } from "../words/alerts.ts";
import { sharedWords } from "../words/shared.ts";

export interface AlertsPageProps {
  readonly alerts: readonly Alert[];
  readonly entries: typeof alertEntries;
  readonly course: LineChartProps["series"][number]["points"];
  readonly busy?: boolean;
  /** What the address of the page says. */
  readonly defaultOpen?: string;
  readonly defaultFilters?: FilterValue;
  readonly defaultMuting?: boolean;
  /** These three say whether it worked. */
  readonly onTake: (id: string) => Promise<boolean>;
  readonly onSettle: (id: string) => Promise<boolean>;
  readonly onMute: (id: string, seconds: number, why: string) => Promise<boolean>;
}

export function AlertsPage(props: AlertsPageProps) {
  const { alerts, entries, course, busy = false, onTake, onSettle, onMute } = props;
  const { defaultOpen, defaultFilters = { state: ["open"] }, defaultMuting = false } = props;
  const words = useWords(alertsWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const [open, setOpen] = useState(defaultOpen);
  const [muting, setMuting] = useState(defaultMuting);
  const alert = alerts.find(({ id }) => id === open);
  const count = (state: Alert["state"]) => alerts.filter((one) => one.state === state).length;

  const found = useMemo(() => {
    const wanted = search.toLowerCase();
    return alerts.filter(
      ({ subject, state, team }) =>
        subject.toLowerCase().includes(wanted) &&
        (filters.state?.includes(state) ?? true) &&
        (filters.team?.includes(team) ?? true),
    );
  }, [alerts, search, filters]);

  const columns = useMemo(
    (): readonly TableColumn<Alert>[] => [
      {
        id: "alert",
        label: words.alert,
        cell: ({ subject, reason, severe }) => (
          <Identity
            kind="thing"
            icon={severe ? "danger" : "warning"}
            label={subject}
            description={shared.alertReason[reason]}
          />
        ),
      },
      {
        id: "since",
        label: words.since,
        cell: ({ since }) => <Time at={since} />,
        sortValue: ({ since }) => since,
      },
    ],
    [words, shared],
  );

  /** A decision leads to the next alert, so that nobody has to go back to the list for it. */
  const goOn = (said: string) => {
    toast({ title: said, status: "success" });
    const next = found[found.findIndex(({ id }) => id === open) + 1];
    setOpen(next?.id);
  };

  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={alerts.length > 0 && words.facts(count("open"), count("taken"))}
          actions={
            <>
              <LiveIndicator busy={busy} />
              <Button icon="settings" href="/settings/alerts">
                {words.rules}
              </Button>
            </>
          }
        />
      }
    >
      <ListDetail
        label={alert ? words.about(alert) : words.alert}
        listWidth="half"
        onClose={() => setOpen(undefined)}
        empty={
          found.length > 0 && (
            <EmptyState
              reason="nothing-yet"
              icon="alert"
              title={words.pick}
              description={words.pickText}
            />
          )
        }
        detail={
          alert && (
            <Section
              title={alert.subject}
              description={words.says(alert)}
              actions={
                <>
                  <Button
                    intent="primary"
                    onPress={async () => {
                      if (await onTake(alert.id)) goOn(words.taken(alert.subject));
                    }}
                  >
                    {words.take}
                  </Button>
                  <Button
                    onPress={async () => {
                      if (await onSettle(alert.id)) goOn(words.settled(alert.subject));
                    }}
                  >
                    {words.settle}
                  </Button>
                  <Button icon="mute" emphasis="quiet" onPress={() => setMuting(true)}>
                    {words.mute}
                  </Button>
                </>
              }
            >
              <FactList
                items={[
                  {
                    id: "state",
                    label: words.state,
                    value: (
                      <StatusBadge
                        status={alertStatus[alert.state]}
                        label={shared.alertState[alert.state]}
                      />
                    ),
                  },
                  {
                    id: "severity",
                    label: words.severity,
                    value: alert.severe ? words.severe : words.lesser,
                  },
                  {
                    id: "since",
                    label: words.since,
                    value: <Time at={alert.since} format="exact" />,
                  },
                  { id: "team", label: words.team, value: alert.team },
                  {
                    id: "by",
                    label: words.by,
                    value: alert.by ? (
                      <Identity
                        label={alert.by}
                        kind={alert.by.endsWith("agent") ? "agent" : "person"}
                      />
                    ) : (
                      <Identity kind="nobody" label={words.nobody} />
                    ),
                  },
                  { id: "times", label: words.times, value: words.timesOf(alert.times) },
                ]}
              />
              <LineChart
                label={words.course}
                unit="ms"
                min={0}
                series={[{ id: "response", label: words.course, points: course }]}
                limits={[{ id: "alert", label: words.alertAt, value: 1000, status: "warning" }]}
                description={words.courseSentence}
              />
              <Section title={words.happened}>
                <Timeline
                  items={entries.map(({ id, at, event, by }) => ({
                    id,
                    at,
                    label: words.event[event],
                    ...(by && { by: { label: by.name, kind: by.kind } }),
                    ...(event === "raised" && { status: "danger" as const }),
                  }))}
                />
              </Section>
              <Link href={alert.href}>{words.open}</Link>
            </Section>
          )
        }
      >
        <Stack>
          <FilterBar
            label={words.filter}
            searchLabel={words.search}
            search={search}
            onSearchChange={setSearch}
            value={filters}
            onValueChange={setFilters}
            count={busy ? undefined : found.length}
            items={[
              {
                id: "state",
                label: words.state,
                options: (["open", "taken", "muted"] as const).map((id) => ({
                  id,
                  label: shared.alertState[id],
                  count: count(id),
                })),
              },
              {
                id: "team",
                label: words.team,
                options: [...new Set(alerts.map(({ team }) => team))].map((id) => ({
                  id,
                  label: id,
                })),
              },
            ]}
          />
          <Table
            label={words.title}
            rows={found}
            columns={columns}
            currentRow={open}
            onRowPress={({ id }) => setOpen(id)}
            busy={busy}
            empty={
              count("open") === 0 ? (
                <EmptyState
                  reason="nothing-yet"
                  icon="success"
                  title={words.none}
                  description={words.noneText}
                />
              ) : (
                <EmptyState
                  reason="no-match"
                  title={words.noMatch}
                  actions={<Button onPress={() => setFilters({})}>{shared.clearFilters}</Button>}
                />
              )
            }
          />
        </Stack>
      </ListDetail>
      {alert && (
        <Dialog
          open={muting}
          onOpenChange={setMuting}
          title={words.muteTitle(alert.subject)}
          description={words.muteText}
          actions={
            <>
              <Button submit intent="primary">
                {words.mute}
              </Button>
              <Button onPress={() => setMuting(false)}>{shared.cancel}</Button>
            </>
          }
        >
          <Form
            onSubmit={async (data) => {
              const [seconds, why] = [Number(data.get("for")), String(data.get("why"))];
              if (!(await onMute(alert.id, seconds, why))) return;
              setMuting(false);
              goOn(words.muted(alert.subject));
            }}
          >
            <Field label={words.muteFor} required>
              <DurationInput name="for" defaultValue={7200} min={60} precision="minute" />
            </Field>
            <Field label={words.why} help={words.whyHelp}>
              <Textarea name="why" placeholder={words.whyExample} />
            </Field>
          </Form>
        </Dialog>
      )}
    </Page>
  );
}
