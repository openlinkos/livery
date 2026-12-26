import { Button, FactList, IconButton, Table, type TableColumn } from "@openlinkos/livery";
import { useMemo, useState } from "react";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

interface Machine {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly region: string;
  readonly owner: string | null;
  readonly cpu: number;
  readonly uptime: number;
}

const machines: readonly Machine[] = [
  machine("web-01", "10.0.1.11", "Frankfurt", "Ada Lovelace", 23, 412),
  machine("web-02", "10.0.1.12", "Frankfurt", "Ada Lovelace", 31, 412),
  machine("web-10", "10.0.1.20", "Singapore", null, 4, 18),
  machine("db-primary", "10.0.2.21", "Frankfurt", "Grace Hopper", 71, 96),
  machine("db-replica", "10.0.2.22", "Virginia", "Grace Hopper", 44, 96),
  machine("build-runner", "10.0.9.7", "Virginia", null, 97, 1),
];

function machine(
  name: string,
  address: string,
  region: string,
  owner: string | null,
  cpu: number,
  uptime: number,
): Machine {
  return { id: name, name, address, region, owner, cpu, uptime };
}

const columns: readonly TableColumn<Machine>[] = [
  { id: "name", label: "Name", cell: ({ name }) => name, sortValue: ({ name }) => name },
  { id: "address", label: "Address", cell: ({ address }) => address, optional: true },
  {
    id: "region",
    label: "Region",
    cell: ({ region }) => region,
    sortValue: ({ region }) => region,
    optional: true,
  },
  { id: "owner", label: "Owner", cell: ({ owner }) => owner, optional: true },
  {
    id: "cpu",
    label: "CPU, %",
    kind: "number",
    cell: ({ cpu }) => cpu,
    sortValue: ({ cpu }) => cpu,
  },
  {
    id: "uptime",
    label: "Up, days",
    kind: "number",
    cell: ({ uptime }) => uptime,
    sortValue: ({ uptime }) => uptime,
    optional: true,
  },
];

function Everything() {
  const [selected, setSelected] = useState<readonly string[]>(["web-02"]);
  return (
    <Table
      label="Machines"
      rows={machines}
      columns={columns}
      defaultSort={{ column: "name", direction: "ascending" }}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
      rowHref={({ id }) => `/components/table?machine=${id}`}
      rowActions={({ name }) => (
        <>
          <IconButton icon="terminal" label={`Open a terminal on ${name}`} />
          <IconButton icon="delete" label={`Delete ${name}`} intent="danger" />
        </>
      )}
    />
  );
}

function Opened() {
  const [open, setOpen] = useState("db-primary");
  return (
    <Table
      label="Machines, one of them open"
      rows={machines.slice(0, 4)}
      columns={columns.slice(0, 3)}
      currentRow={open}
      onRowPress={({ id }) => setOpen(id)}
    />
  );
}

function Opening() {
  return (
    <Table
      label="Machines that open"
      rows={machines}
      columns={columns.slice(0, 3)}
      defaultOpenRows={["db-primary"]}
      rowDetail={({ owner, cpu, uptime }) =>
        owner !== null && (
          <FactList
            items={[
              { id: "owner", label: "Owner", value: owner },
              { id: "cpu", label: "CPU, %", value: cpu },
              { id: "uptime", label: "Up, days", value: uptime },
            ]}
          />
        )
      }
    />
  );
}

function Nested() {
  const [open, setOpen] = useState<string[]>(["web-01"]);
  const [selected, setSelected] = useState<string[]>(["db-replica"]);
  return (
    <Table
      label="Machines and what stands in for them"
      rows={machines}
      columns={columns}
      rowParent={({ id }) =>
        ({ "web-02": "web-01", "web-10": "web-01", "db-replica": "db-primary" })[id] ?? null
      }
      openRows={open}
      onOpenRowsChange={setOpen}
      selectable
      selected={selected}
      onSelectedChange={setSelected}
    />
  );
}

function Thousands() {
  const rows = useMemo(
    () =>
      Array.from({ length: 5000 }, (_, index) => {
        const { region, owner } = machines[index % machines.length] as Machine;
        const number = String(index + 1).padStart(4, "0");
        return machine(
          `node-${number}`,
          `10.1.${index >> 8}.${index & 255}`,
          region,
          owner,
          (index * 37) % 101,
          (index * 13) % 400,
        );
      }),
    [],
  );
  return <Table label="Nodes" rows={rows} columns={columns} selectable />;
}

function Conditions() {
  const [step, setStep] = useState(0);
  const conditions = [
    { name: "loading", props: { rows: [], busy: true } },
    { name: "loading again", props: { rows: machines.slice(0, 3), busy: true } },
    { name: "failed", props: { rows: [], error: "The server did not answer within 10 seconds." } },
    {
      name: "out of date",
      props: {
        rows: machines.slice(0, 3),
        stale: true,
        error: "The connection was lost at 14:02.",
      },
    },
    { name: "empty", props: { rows: [] } },
  ] as const;
  const { name, props } = conditions[step % conditions.length] ?? conditions[0];
  return (
    <>
      <Button onPress={() => setStep(step + 1)}>{`Now: ${name}. Show the next`}</Button>
      <Table
        label="Machines in several conditions"
        columns={columns}
        empty="No machines yet. Add the first one with its address."
        onRetry={() => setStep(step + 1)}
        {...props}
      />
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Sort, choose, open, hide columns", Show: Everything },
  { title: "One row open beside the table", Show: Opened },
  {
    title: "In groups",
    Show: () => (
      <Table
        label="Machines by region"
        rows={machines}
        columns={columns.filter(({ id }) => id !== "region")}
        rowGroup={({ region }) => region}
        groupSummary={(rows) => `at most ${Math.max(...rows.map(({ cpu }) => cpu))} % CPU`}
      />
    ),
  },
  { title: "Rows that open", Show: Opening },
  { title: "Rows under rows", Show: Nested },
  {
    title: "In little room it is a list",
    Show: () => (
      <Room tight>
        <Everything />
      </Room>
    ),
  },
  { title: "Five thousand rows", Show: Thousands },
  { title: "Loading, failed, out of date, empty", Show: Conditions },
  {
    title: "Long words and Chinese",
    Show: () => (
      <Table
        label="Long names"
        rows={[
          machine(
            "db-primary-eu-central-1a-replacement-2.internal.example.com",
            "2001:db8:85a3:0000:0000:8a2e:0370:7334",
            "Frankfurt am Main, Rechenzentrum 3",
            "Donaudampfschifffahrtsgesellschaft",
            100,
            1204,
          ),
          machine("数据库主节点", "10.0.2.21", "新加坡可用区一", "运维值班组", 71, 96),
        ]}
        columns={columns}
        selectable
      />
    ),
  },
];
