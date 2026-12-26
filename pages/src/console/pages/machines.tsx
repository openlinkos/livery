import {
  Amount,
  BulkBar,
  Button,
  Callout,
  Code,
  CodeBlock,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FilterBar,
  type FilterValue,
  IconButton,
  Identity,
  LiveIndicator,
  Meter,
  Page,
  PageHeader,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Tag,
  Time,
  toast,
} from "@openlinkos/livery";
import { useCallback, useMemo, useState } from "react";
import { machineStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import { groups, type Machine, regions } from "../data/machines.ts";
import { machinesWords } from "../words/machines.ts";
import { sharedWords } from "../words/shared.ts";

export interface MachinesPageProps {
  readonly machines: readonly Machine[];
  /** The machines are on their way. */
  readonly busy?: boolean;
  readonly failed?: boolean;
  /** When the last report came, once no more come. */
  readonly staleSince?: string;
  readonly onReload: () => void;
  readonly onExport: () => void;
  /** Says whether it was started. */
  readonly onRestart: (ids: readonly string[]) => Promise<boolean>;
  /** Says whether it was started. */
  readonly onMaintain: (ids: readonly string[]) => Promise<boolean>;
  readonly onRemove: (ids: readonly string[]) => void;
  /** What the address of the page says. */
  readonly defaultSearch?: string;
  readonly defaultFilters?: FilterValue;
  readonly defaultSelected?: readonly string[];
  readonly defaultRemoving?: boolean;
  /** The command that adds a machine, while its dialog is open. */
  readonly newMachine?: { readonly command: string };
}

const addressOf = ({ id }: Machine) => `/machines/${id}`;
const urgency = ["offline", "strained", "unknown", "maintenance", "up"] as const;

export function MachinesPage({
  machines,
  busy = false,
  failed = false,
  staleSince,
  onReload,
  onExport,
  onRestart,
  onMaintain,
  onRemove,
  defaultSearch = "",
  defaultFilters = {},
  defaultSelected = [],
  defaultRemoving = false,
  newMachine,
}: MachinesPageProps) {
  const words = useWords(machinesWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState(defaultSearch);
  const [filters, setFilters] = useState(defaultFilters);
  const [selected, setSelected] = useState(defaultSelected);
  const [removing, setRemoving] = useState(defaultRemoving);
  const [adding, setAdding] = useState(newMachine !== undefined);

  const columns = useMemo(
    (): readonly TableColumn<Machine>[] => [
      {
        id: "name",
        label: words.name,
        cell: ({ name, description }) => (
          <Identity kind="machine" label={name} description={description} />
        ),
        sortValue: ({ name }) => name,
      },
      {
        id: "condition",
        label: words.condition,
        cell: ({ condition }) => (
          <StatusBadge status={machineStatus[condition]} label={shared.machine[condition]} />
        ),
        // What needs a person comes first.
        sortValue: ({ condition }) => urgency.indexOf(condition),
      },
      {
        id: "cpu",
        label: words.cpu,
        kind: "number",
        cell: ({ cpu }) => cpu !== null && <Amount value={cpu} measure="percent" />,
        sortValue: ({ cpu }) => cpu,
      },
      {
        id: "disk",
        label: words.disk,
        cell: ({ name, disk }) =>
          disk.used !== null && (
            <Meter
              label={`${words.disk}, ${name}`}
              labelPosition="hidden"
              measure="bytes"
              value={disk.used}
              max={disk.total}
              status={disk.used / disk.total > 0.9 ? "warning" : undefined}
            />
          ),
        sortValue: ({ disk }) => disk.used && disk.used / disk.total,
      },
      { id: "address", label: words.address, cell: ({ address }) => <Code>{address}</Code> },
      { id: "region", label: words.region, cell: ({ region }) => region, optional: true },
      {
        id: "seen",
        label: words.seen,
        cell: ({ seen }) => <Time at={seen} />,
        sortValue: ({ seen }) => seen,
      },
      {
        id: "agent",
        label: words.agent,
        cell: ({ agent }) => <Code>{agent}</Code>,
        optional: true,
      },
    ],
    [words, shared],
  );

  // The same function while nothing changed, so that the rows are not drawn anew with the page.
  const actions = useCallback(
    (machine: Machine) => (
      <IconButton
        icon="terminal"
        label={words.terminal(machine.name)}
        href={`${addressOf(machine)}/terminal`}
      />
    ),
    [words],
  );

  const found = useMemo(() => {
    const wanted = search.toLowerCase();
    return machines.filter(
      ({ name, address, tags, condition, region, group }) =>
        [name, address, ...tags].some((text) => text.toLowerCase().includes(wanted)) &&
        (filters.condition?.includes(condition) ?? true) &&
        (filters.region?.includes(region) ?? true) &&
        (filters.group?.includes(group) ?? true),
    );
  }, [machines, search, filters]);

  // Nobody should act on rows that a new filter has taken out of sight.
  const narrow = (nextSearch: string, nextFilters: FilterValue) => {
    setSearch(nextSearch);
    setFilters(nextFilters);
    setSelected([]);
  };

  const offline = machines.filter(({ condition }) => condition === "offline").length;
  const count = (key: "condition" | "region" | "group", value: string) =>
    machines.filter((machine) => machine[key] === value).length;
  const isNew = machines.length === 0 && !busy && !failed;

  return (
    <Page
      header={
        <PageHeader
          title={words.title}
          description={machines.length > 0 && words.facts(machines.length, offline)}
          actions={
            <>
              {machines.length > 0 && (
                <LiveIndicator
                  stale={staleSince !== undefined}
                  since={staleSince}
                  onRetry={onReload}
                />
              )}
              {!isNew && (
                <IconButton
                  icon="download"
                  label={words.export}
                  emphasis="normal"
                  onPress={onExport}
                />
              )}
              <Button intent="primary" icon="add" onPress={() => setAdding(true)}>
                {words.add}
              </Button>
            </>
          }
        />
      }
    >
      {isNew ? (
        <EmptyState
          reason="nothing-yet"
          icon="machine"
          title={words.noneTitle}
          description={words.noneText}
          actions={
            <Button icon="add" onPress={() => setAdding(true)}>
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
            onSearchChange={(next) => narrow(next, filters)}
            value={filters}
            onValueChange={(next) => narrow(search, next)}
            count={busy || failed ? undefined : found.length}
            items={[
              {
                id: "condition",
                label: words.condition,
                options: urgency.map((id) => ({
                  id,
                  label: shared.machine[id],
                  count: count("condition", id),
                })),
              },
              {
                id: "region",
                label: words.region,
                options: regions.map((id) => ({ id, label: id, count: count("region", id) })),
              },
              {
                id: "group",
                label: words.group,
                options: groups.map((id) => ({ id, label: id, count: count("group", id) })),
              },
            ]}
          />
          <Table
            label={words.title}
            rows={found}
            columns={columns}
            defaultSort={{ column: "condition", direction: "ascending" }}
            defaultHiddenColumns={["agent"]}
            rowHref={addressOf}
            rowActions={actions}
            selectable
            selected={selected}
            onSelectedChange={setSelected}
            busy={busy}
            stale={staleSince !== undefined}
            error={failed ? words.error : undefined}
            onRetry={onReload}
            empty={
              <EmptyState
                reason="no-match"
                title={words.noMatch}
                description={words.noMatchText}
                actions={<Button onPress={() => narrow("", {})}>{shared.clearFilters}</Button>}
              />
            }
          />
          <BulkBar
            count={selected.length}
            total={found.length}
            onSelectAll={() => setSelected(found.map(({ id }) => id))}
            onClear={() => setSelected([])}
            items={[
              {
                id: "restart",
                label: words.restart,
                icon: "refresh",
                onPress: async () => {
                  if (!(await onRestart(selected))) return;
                  toast({ title: words.restarted(selected.length) });
                  setSelected([]);
                },
              },
              {
                id: "maintenance",
                label: words.maintenance,
                icon: "maintenance",
                onPress: async () => {
                  if (!(await onMaintain(selected))) return;
                  toast({ title: words.inMaintenance(selected.length) });
                },
              },
              {
                id: "remove",
                label: words.remove,
                icon: "delete",
                intent: "danger",
                onPress: () => setRemoving(true),
              },
            ]}
          />
        </Stack>
      )}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={words.removeTitle(selected.length)}
        description={words.removeText}
        items={[
          { id: "history", label: words.lost.history, count: 90 },
          { id: "monitors", label: words.lost.monitors, count: selected.length * 2 },
          { id: "rules", label: words.lost.rules, count: 4 },
        ]}
        action={words.removeAction}
        phrase={String(selected.length)}
        onConfirm={() => {
          onRemove(selected);
          setSelected([]);
        }}
      />
      <Dialog
        open={adding}
        onOpenChange={setAdding}
        title={words.addTitle}
        description={words.addText}
        width="regular"
        shownOnce
        actions={<Button onPress={() => setAdding(false)}>{words.done}</Button>}
      >
        <CodeBlock kind="command" title={words.addCommand} code={newMachine?.command ?? ""} />
        <Callout status="warning">{words.addOnce}</Callout>
        <StatusBadge status="info" label={words.waiting} />
      </Dialog>
    </Page>
  );
}

/** The tags of a machine, in one line. */
export const Tags = ({ tags }: { readonly tags: readonly string[] }) =>
  tags.map((tag) => <Tag key={tag} label={tag} />);
