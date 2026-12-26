import { BulkBar, Table } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const machines = ["web-01", "web-02", "web-10", "db-primary", "db-replica"].map((id) => ({ id }));

function WithATable() {
  const [selected, setSelected] = useState<readonly string[]>(["web-01", "db-primary"]);
  return (
    <>
      <Table
        label="Machines"
        rows={machines}
        columns={[{ id: "name", label: "Name", cell: ({ id }) => id }]}
        selectable
        selected={selected}
        onSelectedChange={setSelected}
      />
      <BulkBar
        count={selected.length}
        total={12}
        onSelectAll={() => setSelected(Array.from({ length: 12 }, (_, index) => `all-${index}`))}
        onClear={() => setSelected([])}
        items={[
          { id: "restart", label: "Restart", icon: "refresh" },
          { id: "stop", label: "Stop" },
          {
            id: "delete",
            label: "Delete",
            icon: "delete",
            intent: "danger",
            onPress: () => setSelected([]),
          },
        ]}
      />
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Under a table", Show: WithATable },
  {
    title: "Every intent, disabled and busy",
    Show: () => (
      <BulkBar
        count={1204}
        total={1204}
        onClear={() => {}}
        items={[
          { id: "apply", label: "Apply", intent: "primary" },
          { id: "export", label: "Export", busy: true },
          { id: "move", label: "Move", disabled: true },
          { id: "delete", label: "Delete", intent: "danger" },
        ]}
      />
    ),
  },
  {
    title: "Nothing chosen: nothing to see",
    Show: () => <BulkBar count={0} items={[{ id: "stop", label: "Stop" }]} />,
  },
  {
    title: "Long words and Chinese",
    Show: () => (
      <BulkBar
        count={3}
        total={48000}
        onSelectAll={() => {}}
        onClear={() => {}}
        items={[
          { id: "rotate", label: "Wiederherstellungsschlüsselverwaltung neu verschlüsseln" },
          { id: "move", label: "移到数据库主节点所在的区域" },
          { id: "delete", label: "删除", intent: "danger" },
        ]}
      />
    ),
  },
];
