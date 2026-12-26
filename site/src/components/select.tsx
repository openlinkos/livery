import { Field, Select } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const regions = [
  { id: "eu", label: "Europe", description: "Frankfurt", icon: "location", group: "Near" },
  { id: "us", label: "America", description: "Virginia", icon: "location", group: "Far" },
  {
    id: "ap",
    label: "Asia",
    description: "Full. More room in March.",
    icon: "location",
    group: "Far",
    disabled: true,
  },
  { id: "au", label: "Australia", description: "Sydney", icon: "location", group: "Far" },
] as const;

const databases = [
  { id: "a", label: "db-primary-eu-central-1a.internal.example.com" },
  { id: "b", label: "数据库主节点的备份与恢复策略配置" },
];

export const examples: readonly Example[] = [
  {
    title: "With groups, icons and descriptions",
    Show: () => (
      <Field label="Region">
        <Select items={regions} defaultValue="eu" />
      </Field>
    ),
  },
  {
    title: "Nothing picked yet",
    Show: () => (
      <>
        <Select label="Region" items={regions} />
        <Select label="Region" items={regions} placeholder="任何地区" />
      </>
    ),
  },
  {
    title: "Long names",
    Show: () => <Select label="Machine" items={databases} defaultValue="a" />,
  },
  {
    title: "Being loaded, and with nothing to pick",
    Show: () => (
      <>
        <Select label="Being loaded" items={[]} busy />
        <Select label="Nothing to pick" items={[]} />
      </>
    ),
  },
  {
    title: "Not accepted",
    Show: () => (
      <Field label="Region" error="Asia is full. Choose another region.">
        <Select items={regions} defaultValue="ap" />
      </Field>
    ),
  },
  {
    title: "Not available, and only to read",
    Show: () => (
      <>
        <Select label="Not available" items={regions} defaultValue="eu" disabled />
        <Select label="Only to read" items={regions} defaultValue="eu" readOnly />
      </>
    ),
  },
];
