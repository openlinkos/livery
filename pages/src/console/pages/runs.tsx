import {
  Amount,
  Button,
  Callout,
  EmptyState,
  FilterBar,
  type FilterValue,
  Identity,
  LogViewer,
  Page,
  PageHeader,
  Split,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Time,
  Timeline,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { runStatus, stepStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Run } from "../data/runs.ts";
import { runWords } from "../words/run.ts";
import { runsWords } from "../words/runs.ts";
import { sharedWords } from "../words/shared.ts";

export interface RunsPageProps {
  readonly runs: readonly Run[];
  /** The runs that are open at the start. */
  readonly defaultOpen?: readonly string[];
}

const states = ["running", "done", "failed", "stopped"] as const;

export function RunsPage({ runs, defaultOpen = [] }: RunsPageProps) {
  const words = useWords(runsWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<FilterValue>({});
  const columns = useMemo(
    (): readonly TableColumn<Run>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ id, name }) => (
          <Identity kind="thing" icon="package" label={name} description={id} />
        ),
        sortValue: ({ name }) => name,
      },
      {
        id: "state",
        label: words.state,
        cell: ({ state }) => <StatusBadge status={runStatus[state]} label={words.states[state]} />,
      },
      {
        id: "machines",
        label: words.machines,
        kind: "number",
        cell: ({ done, total }) => words.share(done, total),
        sortValue: ({ total }) => total,
      },
      {
        id: "by",
        label: words.by,
        cell: ({ by }) => <Identity kind={by.kind} label={by.name} />,
        optional: true,
      },
      {
        id: "started",
        label: words.started,
        cell: ({ started }) => <Time at={started} />,
        sortValue: ({ started }) => started,
      },
      {
        id: "took",
        label: words.took,
        kind: "number",
        cell: ({ took }) => <Amount value={took} measure="seconds" />,
        sortValue: ({ took }) => took,
      },
    ],
    [words],
  );
  const found = useMemo(() => {
    const wanted = search.toLowerCase();
    return runs.filter(
      ({ id, name, by, state }) =>
        `${id} ${name} ${by.name}`.toLowerCase().includes(wanted) &&
        (filters.state?.includes(state) ?? true),
    );
  }, [runs, search, filters]);
  const clear = () => {
    setSearch("");
    setFilters({});
  };
  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={words.facts}
          actions={
            <Button intent="primary" icon="play" href="/runs/new">
              {words.start}
            </Button>
          }
        />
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
          count={found.length}
          items={[
            {
              id: "state",
              label: words.state,
              options: states.map((id) => ({
                id,
                label: words.states[id],
                count: runs.filter(({ state }) => state === id).length,
              })),
            },
          ]}
        />
        <Table
          label={words.title}
          rows={found}
          columns={columns}
          rowDetail={(run) => <RunDetail run={run} />}
          defaultOpenRows={defaultOpen}
          empty={
            <EmptyState
              reason="no-match"
              title={words.noMatch}
              actions={<Button onPress={clear}>{shared.clearFilters}</Button>}
            />
          }
        />
      </Stack>
    </Page>
  );
}

/** What one wants to know of a run before one goes to it, or instead. */
function RunDetail({ run }: { readonly run: Run }) {
  const { id, name, state, steps, lines } = run;
  const words = useWords(runsWords);
  const one = useWords(runWords);
  return (
    <Stack>
      {state === "failed" && (
        <Callout status="danger" title={words.failedTitle}>
          {words.failedText}
        </Callout>
      )}
      <Split
        side={
          <Timeline
            items={steps.map(({ id: step, at, state: how }) => ({
              id: step,
              label: one.step[step],
              ...(at && { at }),
              ...(stepStatus[how] && { status: stepStatus[how] }),
              ...(how === "waiting" && { description: one.waiting }),
            }))}
          />
        }
      >
        <Stack>
          <LogViewer label={words.output(name)} lines={lines} live={state === "running"} />
          <Button href={`/runs/${id}`}>{words.page}</Button>
        </Stack>
      </Split>
    </Stack>
  );
}
