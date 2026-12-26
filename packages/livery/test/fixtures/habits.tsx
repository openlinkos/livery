/**
 * Pages as people and models write them at the first try, after the examples of a dozen other
 * libraries. All of it has to compile and to work. When something here looks odd, it is meant: the
 * state is as plain as `useState` makes it, and nothing is annotated that does not have to be.
 */
import {
  Button,
  Card,
  Checkbox,
  Combobox,
  ConfirmDialog,
  DateTimeInput,
  Dialog,
  DurationInput,
  EmptyState,
  Field,
  FileInput,
  FilterBar,
  Form,
  Grid,
  IconButton,
  LineChart,
  Menu,
  NumberInput,
  ObjectSwitcher,
  Page,
  PageHeader,
  Pagination,
  RadioGroup,
  SearchInput,
  Section,
  SegmentedControl,
  Select,
  Stack,
  Stat,
  StatusBadge,
  Switch,
  Table,
  Tabs,
  Tag,
  TextInput,
  TimeRangeInput,
  Tree,
} from "@openlinkos/livery";
import { useRef, useState } from "react";

interface Machine {
  id: string;
  name: string;
  region: string;
  cpu: number;
  up: boolean;
}

const machines: Machine[] = [
  { id: "1", name: "api-1", region: "eu", cpu: 41, up: true },
  { id: "2", name: "db-1", region: "us", cpu: 93, up: false },
];

/** State that is a list, a set of filters, a page number, and an object that may not be there. */
export function MachinesPage() {
  const [selected, setSelected] = useState<string[]>([]);
  const [filters, setFilters] = useState<Record<string, string[]>>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<Machine | null>(null);
  const [rows, setRows] = useState(machines);
  const { region: regions } = filters;
  const found = rows.filter(
    (row) => row.name.includes(search) && (!regions || regions.includes(row.region)),
  );
  return (
    <Page
      header={
        <PageHeader
          title="Machines"
          actions={
            <Button intent="primary" icon="add" onPress={() => {}}>
              Add machine
            </Button>
          }
        />
      }
    >
      <FilterBar
        label="Filter machines"
        searchLabel="Search names"
        search={search}
        onSearchChange={setSearch}
        value={filters}
        onValueChange={setFilters}
        items={[{ id: "region", label: "Region", options: [{ id: "eu", label: "Europe" }] }]}
      />
      <Table
        label="Machines"
        rows={found}
        columns={[
          { id: "name", label: "Name", cell: (row) => row.name, sortValue: (row) => row.name },
          {
            id: "state",
            label: "State",
            cell: (row) => (
              <StatusBadge
                status={row.up ? "success" : "danger"}
                label={row.up ? "Running" : "Down"}
              />
            ),
          },
          { id: "cpu", label: "CPU", kind: "number", cell: (row) => `${row.cpu} %` },
        ]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
        rowActions={(row) => (
          <Menu
            trigger={<IconButton icon="more" label={`Actions for ${row.name}`} />}
            items={[
              { id: "edit", label: "Edit", icon: "edit", onPress: () => {} },
              { id: "delete", label: "Delete", intent: "danger", onPress: () => setToDelete(row) },
            ]}
          />
        )}
        empty={
          <EmptyState
            reason="no-match"
            title="Nothing found"
            actions={<Button onPress={() => setFilters({})}>Clear filters</Button>}
          />
        }
      />
      <Pagination
        label="Pages of machines"
        page={page}
        pageSize={20}
        count={120}
        onPageChange={setPage}
      />
      <ConfirmDialog
        title={`Delete ${toDelete?.name}?`}
        description="This cannot be undone."
        action="Delete"
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        onConfirm={() => setRows(rows.filter((row) => row.id !== toDelete?.id))}
      />
    </Page>
  );
}

type Kind = "http" | "tcp" | "ping";

/** Entries outside of the component, without `as const`. */
const kinds = [
  { id: "http", label: "HTTP" },
  { id: "tcp", label: "TCP" },
  { id: "ping", label: "Ping" },
];

/** State that is a union, a plain string, a number that is always there, and one that may not be. */
export function MonitorForm({ regions }: { regions: { id: string; name: string }[] }) {
  const [kind, setKind] = useState<Kind>("http");
  const [method, setMethod] = useState("GET");
  const [port, setPort] = useState(443);
  const [limit, setLimit] = useState<number | null>(null);
  const [every, setEvery] = useState(60);
  const [where, setWhere] = useState<string[]>(["eu"]);
  const [owner, setOwner] = useState("ada");
  const [backup, setBackup] = useState<string | null>(null);
  const [region, setRegion] = useState<string>();
  const [starts, setStarts] = useState("");
  const [paused, setPaused] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<{ name?: string }>({});
  const name = useRef<HTMLInputElement>(null);

  async function handleSubmit(data: FormData) {
    if (!data.get("name")) {
      setErrors({ name: "Enter a name." });
      name.current?.focus();
      return;
    }
    await Promise.resolve();
  }

  return (
    <Form
      onSubmit={handleSubmit}
      actions={
        <Button submit intent="primary">
          Create monitor
        </Button>
      }
    >
      <Field label="Name" error={errors.name} required>
        <TextInput name="name" ref={name} />
      </Field>
      <Field label="Kind">
        <RadioGroup items={kinds} value={kind} onValueChange={setKind} />
      </Field>
      <Field label="Kind again">
        <Select items={kinds} value={kind} onValueChange={(value) => setKind(value)} />
      </Field>
      <Field label="Method">
        <Select
          items={[
            { id: "GET", label: "GET" },
            { id: "HEAD", label: "HEAD" },
          ]}
          value={method}
          onValueChange={setMethod}
        />
      </Field>
      <Field label="Region">
        <Select
          items={regions.map((one) => ({ id: one.id, label: one.name }))}
          value={region}
          onValueChange={setRegion}
          placeholder="Choose"
        />
      </Field>
      <Field label="Port">
        <NumberInput value={port} onValueChange={setPort} min={1} max={65535} />
      </Field>
      <Field label="Limit">
        <NumberInput value={limit} onValueChange={setLimit} />
      </Field>
      <Field label="Budget">
        <NumberInput clearable value={limit} onValueChange={setLimit} />
      </Field>
      <Field label="Every">
        <DurationInput value={every} onValueChange={setEvery} />
      </Field>
      <Field label="Check from">
        <Checkbox
          items={regions.map((one) => ({ id: one.id, label: one.name }))}
          value={where}
          onValueChange={setWhere}
        />
      </Field>
      <Field label="Owner">
        <Combobox
          items={[
            { id: "ada", label: "Ada" },
            { id: "bob", label: "Bob" },
          ]}
          value={owner}
          onValueChange={setOwner}
        />
      </Field>
      <Field label="Stand-in">
        <Combobox clearable items={kinds} value={backup} onValueChange={setBackup} />
      </Field>
      <Field label="Others">
        <Combobox multiple items={kinds} value={where} onValueChange={setWhere} />
      </Field>
      <Field label="Starts">
        <DateTimeInput value={starts} onValueChange={setStarts} />
      </Field>
      <Field label="Certificate">
        <FileInput value={files} onValueChange={setFiles} />
      </Field>
      <Checkbox label="Paused" value={paused} onValueChange={setPaused} />
      <Switch label="Tell the team" defaultValue />
    </Form>
  );
}

type View = "overview" | "log";

/** Tabs and ranges as unions, columns as a number, values that are only shown. */
export function MachinePage() {
  const [view, setView] = useState<View>("overview");
  const [range, setRange] = useState("PT24H");
  const [scale, setScale] = useState<"linear" | "log">("linear");
  const [folder, setFolder] = useState("etc");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("api-1");
  const [tags, setTags] = useState(["production", "eu"]);
  const [workspace, setWorkspace] = useState("acme");
  return (
    <Stack>
      <ObjectSwitcher
        label="Workspace"
        items={[
          { id: "acme", label: "Acme" },
          { id: "globex", label: "Globex" },
        ]}
        value={workspace}
        onValueChange={setWorkspace}
      />
      <Tabs
        label="Views"
        value={view}
        onValueChange={setView}
        items={[
          { id: "overview", label: "Overview", children: "Up for 41 days." },
          { id: "log", label: "Log", children: "Nothing yet." },
        ]}
      />
      <TimeRangeInput label="Time" value={range} onValueChange={setRange} />
      <SegmentedControl
        label="Scale"
        items={[
          { id: "linear", label: "Linear" },
          { id: "log", label: "Logarithmic" },
        ]}
        value={scale}
        onValueChange={setScale}
      />
      <Grid columns={3}>
        <Stat label="Load" value={0.41} measure="percent" reference="of 8 cores" />
        <Card title="Agent">1.4.2</Card>
      </Grid>
      <Section title="Response time">
        <LineChart
          label="Response time"
          series={[
            {
              id: "p95",
              label: "95 %",
              points: [
                { at: "2026-05-04T08:00:00Z", value: 120 },
                { at: "2026-05-04T09:00:00Z", value: 131 },
              ],
            },
          ]}
          unit="ms"
        />
      </Section>
      <Tree
        label="Files"
        items={[
          { id: "etc", label: "etc", container: true },
          { id: "hosts", label: "hosts", parent: "etc" },
        ]}
        value={folder}
        onValueChange={setFolder}
      />
      {tags.map((tag) => (
        <Tag key={tag} label={tag} onRemove={() => setTags(tags.filter((one) => one !== tag))} />
      ))}
      <SearchInput label="Search" onValueChange={() => {}} />
      <Dialog
        title="Rename"
        trigger={<Button>Rename</Button>}
        open={open}
        onOpenChange={setOpen}
        actions={
          <>
            <Button submit intent="primary">
              Rename
            </Button>
            <Button onPress={() => setOpen(false)}>Cancel</Button>
          </>
        }
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
          }}
        >
          <Field label="Name">
            <TextInput value={name} onValueChange={setName} />
          </Field>
        </form>
      </Dialog>
    </Stack>
  );
}

/** Nothing has come from the server yet. */
export function EmptyPage() {
  return (
    <>
      <Table label="Machines" rows={[]} columns={[]} />
      <Select label="Region" items={[]} />
    </>
  );
}
