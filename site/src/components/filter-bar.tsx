import { FilterBar, type FilterValue, Table } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const machines = [
  { id: "web-01", region: "Frankfurt", state: "up" },
  { id: "web-02", region: "Frankfurt", state: "up" },
  { id: "web-10", region: "Singapore", state: "down" },
  { id: "db-primary", region: "Frankfurt", state: "up" },
  { id: "db-replica", region: "Virginia", state: "up" },
  { id: "build-runner", region: "Virginia", state: "down" },
];

const regions = [
  ...["Frankfurt", "Singapore", "Virginia", "São Paulo", "Tokyo"],
  ...["Sydney", "Mumbai", "Montréal", "Stockholm"],
];

const items = [
  {
    id: "region",
    label: "Region",
    options: regions.map((label) => ({
      id: label,
      label,
      count: machines.filter(({ region }) => region === label).length,
      disabled: label === "Stockholm",
    })),
  },
  {
    id: "state",
    label: "State",
    single: true,
    options: [
      { id: "up", label: "Up" },
      { id: "down", label: "Down" },
    ],
  },
];

function AboveATable() {
  const [search, setSearch] = useState("");
  const [value, setValue] = useState<FilterValue>({ region: ["Frankfurt"] });
  const passes = (filter: string, option: string) => value[filter]?.includes(option) ?? true;
  const found = machines.filter(
    ({ id, region, state }) =>
      id.includes(search) && passes("region", region) && passes("state", state),
  );
  return (
    <>
      <FilterBar
        label="Filter machines"
        searchLabel="Search names"
        search={search}
        onSearchChange={setSearch}
        items={items}
        value={value}
        onValueChange={setValue}
        count={found.length}
      />
      <Table
        label="Machines"
        rows={found}
        columns={[
          { id: "name", label: "Name", cell: ({ id }) => id },
          { id: "region", label: "Region", cell: ({ region }) => region },
          { id: "state", label: "State", cell: ({ state }) => state },
        ]}
        empty="No machine matches these filters."
      />
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Above a table", Show: AboveATable },
  {
    title: "Only a search",
    Show: () => <FilterBar label="Search keys" searchLabel="Search names and fingerprints" />,
  },
  {
    title: "Several options of one filter, one of the other",
    Show: () => (
      <FilterBar
        label="Filter nodes"
        items={items}
        defaultValue={{ region: ["Tokyo", "Mumbai", "Sydney"], state: ["down"] }}
        count={12480}
      />
    ),
  },
  {
    title: "Long words and Chinese",
    Show: () => (
      <FilterBar
        label="Filter backups"
        searchLabel="Wiederherstellungsschlüsselverwaltung durchsuchen, 搜索数据库主节点"
        items={[
          {
            id: "host",
            label: "数据库主节点",
            options: [
              { id: "a", label: "db-primary-eu-central-1a-replacement-2.internal.example.com" },
              { id: "b", label: "数据库主节点的备份与恢复策略配置" },
            ],
          },
        ]}
        defaultValue={{ host: ["a"] }}
      />
    ),
  },
];
