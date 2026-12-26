// What the picture of a component shows, where the first example on its page does not do: that one is
// there to be tried, has every variant beside each other, or needs more room than a small picture has.
// A component that is not here has its picture taken of the first example.
import {
  AppShell,
  Breadcrumb,
  Button,
  Card,
  Code,
  Collapsible,
  Combobox,
  CopyButton,
  DateTimeInput,
  Drawer,
  DurationInput,
  EmptyState,
  FactList,
  Field,
  FileInput,
  Grid,
  Icon,
  IconButton,
  Inline,
  LineChart,
  Link,
  ListDetail,
  LiveIndicator,
  Menu,
  NavList,
  ObjectSwitcher,
  OneTimeCodeInput,
  Page,
  PageHeader,
  Popover,
  RadioGroup,
  SaveBar,
  SearchInput,
  Section,
  Select,
  Skeleton,
  Split,
  Stack,
  Stat,
  StatusBadge,
  Switch,
  Table,
  Tabs,
  Tag,
  Terminal,
  TextInput,
  TimeRangeInput,
} from "@openlinkos/livery";
import { manifests } from "@openlinkos/livery-pages/manifest";
import type { IconName } from "@openlinkos/livery-spec";
import type { ComponentType } from "react";

const href = "/";
const load = [12, 14, 13, 18, 22, 19, 24, 31, 28, 26, 33, 41, 38, 35, 29, 27, 31, 30, 26, 24];
const icons = [
  ...["machine", "database", "network", "key", "terminal", "branch"],
  ...["alert", "chart", "clock", "settings", "search", "download"],
] as readonly IconName[];

const machines = [
  { id: "api-gateway", region: "Frankfurt", cpu: 34 },
  { id: "db-primary", region: "Frankfurt", cpu: 71 },
  { id: "db-replica", region: "Virginia", cpu: 44 },
  { id: "edge-sg", region: "Singapore", cpu: 12 },
];
const Machines = ({ rows = machines }: { readonly rows?: typeof machines }) => (
  <Table
    label="Machines"
    rows={rows}
    columns={[
      { id: "name", label: "Name", cell: ({ id }) => id },
      { id: "region", label: "Region", cell: ({ region }) => region },
      { id: "cpu", label: "CPU, %", kind: "number", cell: ({ cpu }) => cpu },
    ]}
  />
);

const names = [{ id: "name", label: "Name", cell: ({ id }: { readonly id: string }) => id }];

/** In the pictures time stands still at this moment. */
const now = Date.parse(manifests[0]?.now ?? "");
const minutesAgo = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

const facts = [
  { id: "address", label: "Address", value: "10.0.0.4" },
  { id: "region", label: "Region", value: "Frankfurt" },
  { id: "version", label: "Version", value: "v2.14.0" },
  { id: "owner", label: "Owner", value: "Ada Lin" },
];

const shell = [
  "web-01 $ docker compose up -d",
  "\u001B[32m✔\u001B[0m Container web-db-1   Started",
  "\u001B[33m!\u001B[0m Container web-api-1  Waiting",
  "web-01 $ ",
].join("\r\n");

/** Every second minute, with a rise that goes over the limit. */
const response = Array.from({ length: 60 }, (_, index) => ({
  at: minutesAgo(2 * (59 - index)),
  value:
    210 + ((index * 37) % 46) + (index > 40 ? Math.max(0, 420 - Math.abs(index - 48) * 60) : 0),
}));

export const portraits: Readonly<Record<string, ComponentType>> = {
  button: () => (
    <>
      <Inline>
        <Button intent="primary" icon="add">
          Add machine
        </Button>
        <Button>Cancel</Button>
      </Inline>
      <Inline>
        <Button intent="danger" icon="delete">
          Delete
        </Button>
        <Button emphasis="quiet" icon="refresh">
          Restart
        </Button>
      </Inline>
    </>
  ),
  icon: () => icons.map((name) => <Icon key={name} name={name} label={name} />),
  "icon-button": () => (
    <Inline>
      <IconButton icon="refresh" label="Restart" emphasis="normal" />
      <IconButton icon="edit" label="Edit" emphasis="normal" />
      <IconButton icon="notification" label="Notifications" emphasis="normal" count={3} />
      <IconButton icon="delete" label="Delete" emphasis="normal" intent="danger" />
      <IconButton icon="add" label="Add" emphasis="normal" intent="primary" />
    </Inline>
  ),
  link: () => (
    <p>
      The last backup of <Link href={href}>orders</Link> is two days old.
    </p>
  ),
  "text-input": () => (
    <Field label="Label" help="Finds the machine in lists.">
      <TextInput icon="tag" defaultValue="production" />
    </Field>
  ),
  breadcrumb: () => (
    <Breadcrumb
      items={[
        { id: "projects", label: "Projects", href },
        { id: "production", label: "production", href },
        { id: "services", label: "Services", href },
      ]}
    />
  ),
  card: () => (
    <Card
      title="api-gateway"
      href={href}
      icon="monitor"
      status="success"
      statusLabel="Up"
      description="Every 1 min, from Frankfurt"
    >
      99.98% in 30 days
    </Card>
  ),
  grid: () => (
    <Grid columns="3">
      {["api-gateway", "billing", "db-primary", "edge-sg", "search", "worker"].map((name) => (
        <Card
          key={name}
          title={name}
          status={name === "db-primary" ? "warning" : "success"}
          statusLabel={name === "db-primary" ? "Slow" : "Up"}
          description="Every 1 min"
        >
          {name === "db-primary" ? "98.2% in 30 days" : "99.98% in 30 days"}
        </Card>
      ))}
    </Grid>
  ),
  inline: () => (
    <Inline>
      <StatusBadge status="success" label="Up" />
      <Tag label="production" />
      <Tag label="eu-central" />
      <Code>v2.14.0</Code>
      <Button icon="refresh">Restart</Button>
    </Inline>
  ),
  stack: () => (
    <Stack>
      <Field label="Name">
        <TextInput defaultValue="api-gateway" />
      </Field>
      <Switch label="Restart when it has failed" defaultValue />
      <Inline>
        <Button intent="primary">Save</Button>
        <Button>Cancel</Button>
      </Inline>
    </Stack>
  ),
  split: () => (
    <Split side={<FactList items={facts} />} sideWidth="third">
      <Machines />
    </Split>
  ),
  page: () => (
    <Page
      header={<PageHeader title="Machines" actions={<Button icon="add">Add machine</Button>} />}
    >
      <Machines rows={machines.slice(0, 3)} />
    </Page>
  ),
  "page-header": () => (
    <PageHeader
      title="api-gateway"
      icon="monitor"
      status="success"
      statusLabel="Up"
      description="Every 1 min, 142 ms on average"
      breadcrumb={<Breadcrumb items={[{ id: "services", label: "Services", href }]} />}
      actions={
        <>
          <Button icon="pause">Pause</Button>
          <Button intent="primary" icon="edit">
            Edit
          </Button>
        </>
      }
      tabs={
        <Tabs
          label="api-gateway"
          value="overview"
          items={[
            { id: "overview", label: "Overview", href },
            { id: "checks", label: "Checks", href, count: 4 },
            { id: "settings", label: "Settings", href },
          ]}
        />
      }
    />
  ),
  section: () => (
    <Section
      title="Notifications"
      description="Who is told when a check fails."
      actions={<Button icon="add">Add</Button>}
    >
      <FactList
        items={[
          { id: "channel", label: "Channel", value: "#operations" },
          { id: "after", label: "Repeat after", value: "30 min" },
        ]}
      />
    </Section>
  ),
  tabs: () => (
    <Tabs
      label="Request"
      items={[
        { id: "request", label: "Request", children: <Code>GET /health</Code> },
        { id: "response", label: "Response", count: 3, children: null },
        { id: "headers", label: "Headers", children: null },
      ]}
    />
  ),
  "search-input": () => (
    <Stack gap="close">
      <SearchInput label="Search machines" defaultValue="db-" />
      <Table label="Machines" rows={machines.slice(1, 3)} columns={names} />
    </Stack>
  ),
  select: () => (
    <Field label="Region">
      <Select
        defaultValue="eu"
        items={[
          { id: "eu", label: "Frankfurt" },
          { id: "us", label: "Virginia" },
          { id: "ap", label: "Singapore" },
        ]}
      />
    </Field>
  ),
  code: () => (
    <Stack gap="close">
      <span>
        <Code>db-primary</Code> runs <Code>v2.14.0</Code>
      </span>
      <Code copy>10.0.0.4</Code>
    </Stack>
  ),
  collapsible: () => (
    <Collapsible label="Last request" defaultOpen>
      <FactList
        items={[
          { id: "status", label: "Status", value: "502" },
          { id: "took", label: "Took", value: "30 s" },
        ]}
      />
    </Collapsible>
  ),
  "copy-button": () => (
    <Inline>
      <Code>api-gateway.example.com</Code>
      <CopyButton text="api-gateway.example.com" label="Copy the address" />
    </Inline>
  ),
  "object-switcher": () => (
    <ObjectSwitcher
      label="Cluster"
      defaultValue="eu"
      items={[
        { id: "eu", label: "eu-central", icon: "cluster" },
        { id: "us", label: "us-east", icon: "cluster" },
      ]}
    />
  ),
  menu: () => (
    <Menu
      trigger={<Button icon="more">More</Button>}
      items={[
        { id: "settings", label: "Settings", icon: "settings" },
        { id: "restart", label: "Restart", icon: "refresh", shortcut: "mod+r" },
        { id: "delete", label: "Delete", icon: "delete", intent: "danger" },
      ]}
    />
  ),
  terminal: () => (
    <Terminal label="Shell on web-01" output={(write) => write(shell)} onInput={() => {}} />
  ),
  "line-chart": () => (
    <LineChart
      label="Response time"
      unit="ms"
      series={[{ id: "eu", label: "Frankfurt", points: response }]}
      limits={[{ id: "limit", value: 400, label: "Limit", status: "warning" }]}
    />
  ),
  sparkline: () => <Stat label="Requests" value={18_402} reference="Last 24 hours" trend={load} />,
  stat: () => (
    <Stat label="Average response" value={214} unit="ms" previous={241} reference="Last 24 hours" />
  ),
  skeleton: () => <Skeleton shape="rows" label="Machines" />,
  "live-indicator": () => (
    <Stack>
      <LiveIndicator />
      <LiveIndicator stale since={minutesAgo(8)} onRetry={() => {}} />
    </Stack>
  ),
  "save-bar": () => (
    <SaveBar
      items={[{ id: "name", label: "Name", before: "api-gateway", after: "api-gateway-2" }]}
      onSave={() => {}}
      onDiscard={() => {}}
    />
  ),
  switch: () => (
    <Stack>
      <Switch label="Nightly backup" description="At two o’clock." defaultValue />
      <Switch label="Restart when it has failed" description="At most three times." />
    </Stack>
  ),
  tag: () => (
    <>
      <Tag label="production" />
      <Tag label="eu-central" />
      <Tag label="customer-facing" />
      <Tag label="postgres" onRemove={() => {}} />
    </>
  ),
  table: () => (
    <Table
      label="Machines"
      rows={machines}
      selectable
      defaultSelected={["db-primary"]}
      defaultSort={{ column: "name", direction: "ascending" }}
      columns={[
        { id: "name", label: "Name", cell: ({ id }) => id, sortValue: ({ id }) => id },
        { id: "cpu", label: "CPU, %", kind: "number", cell: ({ cpu }) => cpu },
      ]}
    />
  ),
  "list-detail": () => (
    <ListDetail
      label="api-gateway"
      onClose={() => {}}
      empty={null}
      detail={
        <Section title="api-gateway" actions={<Button icon="refresh">Restart</Button>}>
          <FactList items={facts} />
        </Section>
      }
    >
      <Table
        label="Machines"
        rows={machines}
        currentRow="api-gateway"
        onRowPress={() => {}}
        columns={names}
      />
    </ListDetail>
  ),
  "app-shell": () => (
    <AppShell
      brand="Tarnwick"
      actions={
        <>
          <IconButton icon="search" label="Search" emphasis="quiet" />
          <IconButton icon="notification" label="Notifications" emphasis="quiet" count={3} />
          <IconButton icon="person" label="Account" emphasis="quiet" />
        </>
      }
      sidebar={
        <NavList
          label="Product"
          current="machines"
          items={[
            { id: "overview", label: "Overview", href, icon: "home" },
            { id: "alerts", label: "Alerts", href, icon: "alert", count: 3 },
            { id: "machines", label: "Machines", href, icon: "machine", group: "Infrastructure" },
            { id: "networks", label: "Networks", href, icon: "network", group: "Infrastructure" },
            { id: "vault", label: "Vault", href, icon: "key", group: "Infrastructure" },
            { id: "team", label: "Team", href, icon: "person", group: "Workspace" },
            { id: "settings", label: "Settings", href, icon: "settings", group: "Workspace" },
          ]}
        />
      }
    >
      <Page
        header={
          <PageHeader
            title="Machines"
            actions={
              <Button intent="primary" icon="add">
                Add machine
              </Button>
            }
          />
        }
      >
        <Machines
          rows={[
            ...machines,
            { id: "mail-relay", region: "Frankfurt", cpu: 7 },
            { id: "queue-1", region: "Virginia", cpu: 52 },
            { id: "search", region: "Virginia", cpu: 39 },
            { id: "worker-1", region: "Singapore", cpu: 63 },
          ]}
        />
      </Page>
    </AppShell>
  ),
  drawer: () => (
    <Stack>
      <Drawer
        title="api-gateway"
        description="Frankfurt"
        trigger={<Button>api-gateway</Button>}
        actions={<Button href={href}>Open its page</Button>}
      >
        <FactList items={facts} />
      </Drawer>
      <Machines />
    </Stack>
  ),
  popover: () => (
    <Popover title="Tell me after" trigger={<Button icon="alert">Alerts</Button>}>
      <DurationInput label="Without an answer" precision="minute" defaultValue={300} />
    </Popover>
  ),
  combobox: () => (
    <Field label="Owner">
      <Combobox
        items={[
          { id: "ada", label: "Ada Lin", icon: "person" },
          { id: "grace", label: "Grace Hopper", icon: "person" },
          { id: "watch", label: "Night watch", icon: "agent" },
        ]}
      />
    </Field>
  ),
  "date-time-input": () => (
    <Field label="Maintenance starts" help="Visitors see a page that says so.">
      <DateTimeInput defaultValue="2026-03-01T08:00:00Z" />
    </Field>
  ),
  "time-range-input": () => (
    <Field label="Time">
      <TimeRangeInput defaultValue="PT24H" />
    </Field>
  ),
  "duration-input": () => (
    <Field label="Check every" help="At least 30 seconds.">
      <DurationInput defaultValue={300} min={30} />
    </Field>
  ),
  "one-time-code-input": () => (
    <Field label="Code" help="From your authenticator app.">
      <OneTimeCodeInput defaultValue="4812" />
    </Field>
  ),
  "file-input": () => (
    <Field label="Certificate" help="A PEM file.">
      <FileInput accept={[".pem", ".crt"]} />
    </Field>
  ),
  "radio-group": () => (
    <Field label="Who can see it">
      <RadioGroup
        defaultValue="team"
        items={[
          { id: "me", label: "Only me" },
          { id: "team", label: "My team" },
          { id: "all", label: "Everybody in the workspace" },
        ]}
      />
    </Field>
  ),
  "empty-state": () => (
    <EmptyState
      reason="nothing-yet"
      icon="machine"
      title="No machines yet"
      description="Connect one to see its load and to restart it from here."
      actions={<Button intent="primary">Connect a machine</Button>}
    />
  ),
};
