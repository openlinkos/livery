import {
  BarChart,
  Button,
  Card,
  Checkbox,
  Combobox,
  DateTimeInput,
  Field,
  Form,
  IconButton,
  LineChart,
  LiveryProvider,
  type LiveryStyle,
  LogViewer,
  Menu,
  Meter,
  NumberInput,
  OneTimeCodeInput,
  Page,
  PageHeader,
  Progress,
  RadioGroup,
  Section,
  SegmentedControl,
  Select,
  Sparkline,
  Split,
  Stat,
  StatusBadge,
  Switch,
  Table,
  type TableColumn,
  Tabs,
  TextInput,
  Time,
  TimeRangeInput,
  Tree,
} from "@openlinkos/livery";

interface Machine {
  readonly id: string;
  readonly name: string;
  readonly load: number;
}

const machines: readonly Machine[] = Array.from({ length: 200 }, (_, index) => ({
  id: `m${index}`,
  name: `machine-${index}`,
  load: (index * 37) % 100,
}));
const columns: readonly TableColumn<Machine>[] = [
  { id: "name", label: "Name", cell: ({ name }) => name, sortValue: ({ name }) => name },
  { id: "load", label: "Load", cell: ({ load }) => <Meter label="Load" value={load} /> },
];
const items = [
  { id: "a", label: "First" },
  { id: "b", label: "Second" },
] as const;
const points = Array.from({ length: 40 }, (_, index) => ({
  at: new Date(1_770_000_000_000 + index * 60_000).toISOString(),
  value: (index * 13) % 40,
}));

/** What a product may send from its server: every kind of component that sets something itself. */
export const page = (style?: LiveryStyle) => (
  <LiveryProvider style={style} locale="en" timeZone="Asia/Tokyo" now="2026-03-01T08:00:00Z">
    <Page>
      <PageHeader title="Machines" actions={<Button intent="primary">New machine</Button>} />
      <Section title="Form">
        <Form onSubmit={() => {}} actions={<Button submit>Save</Button>}>
          <Field label="Name" help="As it is called">
            <TextInput name="name" defaultValue="db-1" />
          </Field>
          <Field label="Port">
            <NumberInput name="port" defaultValue={443} />
          </Field>
          <Field label="Region">
            <Select name="region" items={items} defaultValue="a" />
          </Field>
          <Field label="Owner">
            <Combobox name="owner" items={items} defaultValue="b" />
          </Field>
          <Field label="From">
            <DateTimeInput name="from" defaultValue="2026-05-05T10:20:00Z" />
          </Field>
          <Field label="Code">
            <OneTimeCodeInput name="code" />
          </Field>
          <Checkbox name="mail" label="Send mail" defaultValue />
          <Switch name="on" label="Maintenance" />
          <RadioGroup label="Plan" name="plan" items={items} defaultValue="a" />
          <SegmentedControl label="View" items={items} defaultValue="a" />
          <TimeRangeInput label="Range" defaultValue="PT1H" />
        </Form>
      </Section>
      <Split side={<Stat label="Requests" value={1234.5} reference="1.180 yesterday" />}>
        <Card title="Load" status="success" statusLabel="Running">
          <LineChart label="Load" series={[{ id: "a", label: "db-1", points }]} />
          <BarChart
            label="Requests"
            items={[
              { id: "a", label: "db-1", value: 3 },
              { id: "b", label: "db-2", value: 5 },
            ]}
          />
          <Sparkline label="Load" values={points.map(({ value }) => value)} />
          <Progress label="Copying" value={40} />
        </Card>
      </Split>
      <Tabs
        label="Parts"
        items={[
          { ...items[0], children: "One" },
          { ...items[1], children: "Two" },
        ]}
      />
      <Menu
        items={[{ id: "x", label: "Restart" }]}
        trigger={<IconButton icon="more" label="More" />}
      />
      <StatusBadge status="danger" label="Failed" />
      <Time at="2026-03-01T07:00:00Z" />
      <Tree
        label="Files"
        items={[
          { id: "a", label: "etc", container: true },
          { id: "b", label: "hosts", parent: "a" },
        ]}
      />
      <LogViewer
        label="Log"
        lines={Array.from({ length: 300 }, (_, index) => ({
          id: `${index}`,
          text: `line ${index}`,
        }))}
      />
      <Table label="Machines" rows={machines} columns={columns} />
    </Page>
  </LiveryProvider>
);
