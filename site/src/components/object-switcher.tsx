import { Button, ObjectSwitcher } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const workspaces = [
  { id: "acme", label: "Acme", description: "12 machines" },
  { id: "globex", label: "Globex", description: "3 machines" },
  { id: "zh", label: "星辰科技", description: "8 台机器", keywords: ["xingchen"] },
  { id: "old", label: "Initech", description: "Closed on 1 March 2026", disabled: true },
];

const clusters = [
  { id: "eu", label: "eu-central", group: "Production", icon: "cluster" },
  { id: "us", label: "us-east", group: "Production", icon: "cluster" },
  { id: "test", label: "staging", group: "Test", icon: "cluster" },
] as const;

const machines = Array.from({ length: 800 }, (_, index) => ({
  id: String(index),
  label: `machine-${String(index).padStart(3, "0")}`,
  icon: "machine" as const,
  description: `10.0.${index >> 8}.${index & 255}`,
}));

function Loading() {
  const [busy, setBusy] = useState(true);
  return (
    <>
      <ObjectSwitcher
        label="Workspace"
        value="globex"
        items={busy ? [] : workspaces}
        busy={busy}
        onValueChange={() => {}}
      />
      <Button emphasis="quiet" onPress={() => setBusy(!busy)}>
        {busy ? "Let them come" : "Load again"}
      </Button>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Workspaces, with an action",
    Show: () => (
      <ObjectSwitcher
        label="Workspace"
        items={workspaces}
        defaultValue="acme"
        actions={
          <Button emphasis="quiet" icon="add">
            Create a workspace
          </Button>
        }
      />
    ),
  },
  {
    title: "Clusters in groups, and 800 machines",
    Show: () => (
      <>
        <ObjectSwitcher label="Cluster" items={clusters} defaultValue="eu" />
        <ObjectSwitcher label="Machine" items={machines} defaultValue="7" />
      </>
    ),
  },
  {
    title: "None chosen, none there, and one that is not in the list",
    Show: () => (
      <>
        <ObjectSwitcher label="Cluster" items={clusters} />
        <ObjectSwitcher label="Cluster" items={[]} />
        <ObjectSwitcher label="Cluster" items={clusters} defaultValue="ap-south" />
      </>
    ),
  },
  { title: "While they are loaded", Show: Loading },
  {
    title: "A long name",
    Show: () => (
      <ObjectSwitcher
        label="Machine"
        defaultValue="1"
        items={[
          {
            id: "1",
            icon: "machine",
            label:
              "db-primary-eu-central-1a.internal.example.com-wiederherstellungsschlüsselverwaltung",
            description: "数据库主节点，负责订单、支付、库存与用户数据的写入，每天凌晨两点备份一次",
          },
        ]}
      />
    ),
  },
];
