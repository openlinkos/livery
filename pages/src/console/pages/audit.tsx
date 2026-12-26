import {
  Button,
  Code,
  CopyButton,
  Diff,
  Drawer,
  EmptyState,
  FactList,
  FilterBar,
  type FilterValue,
  Identity,
  Page,
  PageHeader,
  Pagination,
  Section,
  Stack,
  StatusBadge,
  Table,
  type TableColumn,
  Time,
  TimeRangeInput,
} from "@openlinkos/livery";
import { useMemo, useState } from "react";
import { useWords } from "../copy.ts";
import type { AuditRecord, Deed } from "../data/records.ts";
import { auditWords } from "../words/audit.ts";
import { sharedWords } from "../words/shared.ts";

export interface AuditPageProps {
  /** The server filters and cuts into pages: this is one page. */
  readonly records: readonly AuditRecord[];
  readonly count: number;
  readonly pageSize: number;
  readonly busy?: boolean;
  readonly failed?: boolean;
  readonly defaultPage?: number;
  readonly defaultSearch?: string;
  readonly defaultFilters?: FilterValue;
  readonly defaultOpen?: string;
  readonly onPeriodChange: (period: string | null) => void;
  readonly onReload: () => void;
  readonly onExport: () => void;
}

const deeds: readonly Deed[] = [
  "sign-in",
  "sign-in-refused",
  "session",
  "command",
  "secret-read",
  "machine-changed",
  "rule-changed",
  "member-added",
  "key-revoked",
];

export function AuditPage(props: AuditPageProps) {
  const { records, count, pageSize, busy = false, failed = false } = props;
  const { onPeriodChange, onReload, onExport } = props;
  const words = useWords(auditWords);
  const shared = useWords(sharedWords);
  const [search, setSearch] = useState(props.defaultSearch ?? "");
  const [filters, setFilters] = useState<FilterValue>(props.defaultFilters ?? {});
  const [page, setPage] = useState(props.defaultPage ?? 1);
  const [open, setOpen] = useState(props.defaultOpen);
  const record = records.find(({ id }) => id === open);

  const columns = useMemo(
    (): readonly TableColumn<AuditRecord>[] => [
      { id: "when", label: words.when, cell: ({ at }) => <Time at={at} format="exact" /> },
      {
        id: "who",
        label: words.who,
        cell: ({ by }) => <Identity kind={by.kind} label={by.name} />,
      },
      { id: "deed", label: words.deed, cell: ({ deed }) => words.deeds[deed] },
      { id: "target", label: words.thing, cell: ({ target }) => target },
      {
        id: "address",
        label: words.address,
        cell: ({ address }) => <Code>{address}</Code>,
        optional: true,
      },
      {
        id: "result",
        label: words.result,
        cell: ({ refused }) =>
          refused ? <StatusBadge status="danger" label={words.refused} /> : words.allowed,
      },
    ],
    [words],
  );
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
            <Button icon="download" onPress={onExport}>
              {words.export}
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
          count={busy || failed ? undefined : count}
          items={[
            {
              id: "deed",
              label: words.deed,
              options: deeds.map((id) => ({ id, label: words.deeds[id] })),
            },
            {
              id: "who",
              label: words.who,
              single: true,
              options: [
                { id: "person", label: words.people },
                { id: "agent", label: words.agents },
              ],
            },
          ]}
        >
          <TimeRangeInput
            label={words.period}
            defaultValue="P7D"
            onValueChange={onPeriodChange}
            choices={["PT24H", "P7D", "P30D", "P90D"]}
            min="2025-02-05"
          />
        </FilterBar>
        <Table
          label={words.title}
          rows={records}
          columns={columns}
          onRowPress={({ id }) => setOpen(id)}
          currentRow={open}
          busy={busy}
          error={failed ? words.error : undefined}
          onRetry={onReload}
          empty={
            <EmptyState
              reason="no-match"
              title={words.noMatch}
              description={words.noMatchText}
              actions={<Button onPress={clear}>{shared.clearFilters}</Button>}
            />
          }
        />
        {count > 0 && !failed && (
          <Pagination
            label={words.pages}
            count={count}
            pageSize={pageSize}
            page={page}
            onPageChange={setPage}
          />
        )}
      </Stack>
      <Drawer
        open={record !== undefined}
        onOpenChange={() => setOpen(undefined)}
        width="regular"
        title={record ? words.about(words.deeds[record.deed], record.target) : ""}
        description={record && <Time at={record.at} format="exact" />}
        actions={
          record && (
            <CopyButton label={words.link} text={words.linkOf(record.id)} emphasis="normal" />
          )
        }
      >
        {record && (
          <Stack gap="wide">
            <FactList
              items={[
                {
                  id: "who",
                  label: words.who,
                  value: <Identity kind={record.by.kind} label={record.by.name} />,
                },
                { id: "deed", label: words.deed, value: words.deeds[record.deed] },
                { id: "target", label: words.thing, value: record.target },
                {
                  id: "address",
                  label: words.address,
                  value: <Code copy>{record.address}</Code>,
                },
                {
                  id: "result",
                  label: words.result,
                  value: record.refused ? (
                    <StatusBadge status="danger" label={words.refused} />
                  ) : (
                    words.allowed
                  ),
                },
                { id: "id", label: words.record, value: <Code copy>{record.id}</Code> },
              ]}
            />
            {record.change && (
              <Section title={words.change}>
                {"patch" in record.change ? (
                  <Diff title={record.change.file} patch={record.change.patch} />
                ) : (
                  <Diff
                    title={record.target}
                    before={record.change.before}
                    after={record.change.after}
                  />
                )}
              </Section>
            )}
          </Stack>
        )}
      </Drawer>
    </Page>
  );
}
