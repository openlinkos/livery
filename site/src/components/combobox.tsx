import { Combobox, Field } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const people = [
  { id: "ada", label: "Ada", description: "Research", icon: "person", group: "People" },
  {
    id: "zhang",
    label: "张伟",
    description: "基础设施",
    icon: "person",
    group: "People",
    keywords: ["zhang wei"],
  },
  { id: "zoe", label: "Zoé", description: "Support", icon: "person", group: "People" },
  { id: "watch", label: "Night watch", icon: "agent", group: "Agents" },
  {
    id: "old",
    label: "Old watch",
    description: "It was stopped in March",
    icon: "agent",
    group: "Agents",
    disabled: true,
  },
] as const;

const machines = Array.from({ length: 3000 }, (_, index) => ({
  id: `m-${index}`,
  label: `worker-${index}`,
  description: `10.0.${Math.floor(index / 250)}.${index % 250}`,
}));

/** Stands for a server that takes a moment. */
function Found() {
  const [items, setItems] = useState(machines.slice(0, 5));
  const [busy, setBusy] = useState(false);
  const search = (words: string) => {
    setBusy(true);
    setTimeout(() => {
      setItems(machines.filter(({ label }) => label.includes(words)).slice(0, 5));
      setBusy(false);
    }, 600);
  };
  return (
    <Field label="Machine" help="The server finds the first five that fit.">
      <Combobox items={items} onSearchCommit={search} busy={busy} defaultValue="m-3" />
    </Field>
  );
}

export const examples: readonly Example[] = [
  {
    title: "One of a few, in groups",
    Show: () => (
      <Field label="Owner">
        <Combobox clearable items={people} defaultValue="zhang" />
      </Field>
    ),
  },
  {
    title: "Several",
    Show: () => (
      <Field label="Tell these people" help="They get a message when the run ends.">
        <Combobox multiple items={people} defaultValue={["ada", "zhang", "watch"]} />
      </Field>
    ),
  },
  {
    title: "One of three thousand",
    Show: () => (
      <Field label="Machine">
        <Combobox items={machines} placeholder="Any machine" />
      </Field>
    ),
  },
  { title: "Found by the server", Show: Found },
  {
    title: "Not accepted",
    Show: () => (
      <Field label="Owner" error="Choose who looks after it." required>
        <Combobox items={people} />
      </Field>
    ),
  },
  {
    title: "Loading, read-only and not available",
    Show: () => (
      <>
        <Combobox label="Loading" items={[]} busy />
        <Combobox
          label="Read-only"
          multiple
          items={people}
          defaultValue={["ada", "zoe"]}
          readOnly
        />
        <Combobox label="Not available" items={people} defaultValue="ada" disabled />
      </>
    ),
  },
];
