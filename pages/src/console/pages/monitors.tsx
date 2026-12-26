import {
  Amount,
  Button,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  type FilterValue,
  IconButton,
  Identity,
  LiveIndicator,
  Menu,
  Page,
  PageHeader,
  Stack,
  StatusBadge,
  StatusStrip,
  Table,
  type TableColumn,
  Time,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { monitorStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Monitor } from "../data/monitors.ts";
import { monitorsWords } from "../words/monitors.ts";
import { sharedWords } from "../words/shared.ts";

export interface MonitorsPageProps {
  readonly monitors: readonly Monitor[];
  readonly busy?: boolean;
  readonly defaultFilters?: FilterValue;
  readonly onPause: (id: string) => void;
  readonly onDuplicate: (id: string) => void;
  readonly onDelete: (id: string) => void;
}

const conditions = ["down", "slow", "up", "paused"] as const;
const kinds = ["http", "tcp", "ping", "certificate", "job"] as const;
const serviceOf = ({ service }: Monitor) => service;
const parentOf = ({ parent }: Monitor) => parent;

export function MonitorsPage(props: MonitorsPageProps) {
  const { monitors, busy = false, defaultFilters = {}, onPause, onDuplicate, onDelete } = props;
  const words = useWords(monitorsWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(defaultFilters);
  const [deleting, setDeleting] = useState<Pick<Monitor, "id" | "name">>();
  const columns = useMemo(
    (): readonly TableColumn<Monitor>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ id, name, kind, target }) => (
          <Identity
            kind="thing"
            icon={kind === "group" ? "folder" : "monitor"}
            label={name}
            description={
              kind === "group"
                ? words.members(monitors.filter(({ parent }) => parent === id).length)
                : target
            }
          />
        ),
      },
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
        cell: ({ uptime }) => uptime !== null && <Amount value={uptime} measure="percent" />,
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
        optional: true,
      },
    ],
    [words, shared, monitors],
  );
  const isNested = monitors.some(({ kind }) => kind === "group");
  const single = monitors.filter(({ kind }) => kind !== "group");
  // What needs a person is seen at once, and the rest is one press away.
  const [open, setOpen] = useState(() =>
    monitors.flatMap(({ parent, condition }) => (parent && condition === "down" ? parent : [])),
  );
  const isNarrowed = search !== "" || Object.keys(filters).length > 0;
  const { found, count, parents } = useMemo(() => {
    const wanted = search.toLowerCase();
    const matching = monitors.filter(
      ({ name, target, condition, kind }) =>
        `${name} ${target}`.toLowerCase().includes(wanted) &&
        (filters.condition?.includes(condition) ?? true) &&
        (filters.kind?.includes(kind) ?? true),
    );
    // A group stays as long as something in it matches, and is open, or nobody would see why.
    const ids = new Set(matching.map(({ id }) => id));
    const parents = [...new Set(matching.flatMap(({ parent }) => parent ?? []))];
    return {
      found: monitors.filter(({ id }) => ids.has(id) || parents.includes(id)),
      count: matching.filter(({ kind }) => kind !== "group").length,
      parents,
    };
  }, [monitors, search, filters]);
  const down = (among: readonly Monitor[]) =>
    among.filter(({ kind, condition }) => kind !== "group" && condition === "down").length;
  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={monitors.length > 0 && words.facts(single.length, down(monitors))}
          actions={
            <>
              {monitors.length > 0 && <LiveIndicator />}
              <Button intent="primary" icon="add" href="/monitors/new">
                {words.add}
              </Button>
            </>
          }
        />
      }
    >
      {monitors.length === 0 && !busy ? (
        <EmptyState
          reason="nothing-yet"
          icon="monitor"
          title={words.noneTitle}
          description={words.noneText}
          actions={
            <Button icon="add" href="/monitors/new">
              {words.add}
            </Button>
          }
        />
      ) : (
        <Stack>
          <FilterBar
            label={words.filter}
            searchLabel={words.search}
            search={search}
            onSearchChange={setSearch}
            value={filters}
            onValueChange={setFilters}
            count={busy ? undefined : count}
            items={[
              {
                id: "condition",
                label: words.condition,
                options: conditions.map((id) => ({
                  id,
                  label: shared.monitor[id],
                  count: single.filter(({ condition }) => condition === id).length,
                })),
              },
              {
                id: "kind",
                label: words.kind,
                options: kinds.map((id) => ({ id, label: shared.monitorKind[id] })),
              },
            ]}
          />
          <Table
            label={words.title}
            rows={found}
            columns={columns}
            rowHref={({ id }) => `/monitors/${id}`}
            rowGroup={isNested ? undefined : serviceOf}
            groupSummary={(members) => words.down(down(members))}
            rowParent={isNested ? parentOf : undefined}
            openRows={isNarrowed ? parents : open}
            onOpenRowsChange={setOpen}
            rowActions={({ id, name, condition }) => (
              <Menu
                trigger={<IconButton icon="more" label={shared.more(name)} />}
                items={[
                  {
                    id: "pause",
                    label: condition === "paused" ? words.resume : words.pause,
                    icon: condition === "paused" ? "play" : "pause",
                    onPress: () => onPause(id),
                  },
                  { id: "edit", label: words.edit, icon: "edit", href: `/monitors/${id}/edit` },
                  {
                    id: "duplicate",
                    label: words.duplicate,
                    icon: "duplicate",
                    onPress: () => onDuplicate(id),
                  },
                  {
                    id: "delete",
                    label: words.remove,
                    icon: "delete",
                    intent: "danger",
                    onPress: () => setDeleting({ id, name }),
                  },
                ]}
              />
            )}
            busy={busy}
            empty={
              <EmptyState
                reason="no-match"
                title={words.noMatch}
                actions={
                  <Button
                    onPress={() => {
                      setSearch("");
                      setFilters({});
                    }}
                  >
                    {shared.clearFilters}
                  </Button>
                }
              />
            }
          />
        </Stack>
      )}
      <ConfirmDialog
        open={deleting !== undefined}
        onOpenChange={() => setDeleting(undefined)}
        title={shared.deleteMonitor.title(deleting?.name ?? "")}
        description={shared.deleteMonitor.text}
        action={shared.deleteMonitor.action}
        onConfirm={() => deleting && onDelete(deleting.id)}
      />
    </Page>
  );
}
