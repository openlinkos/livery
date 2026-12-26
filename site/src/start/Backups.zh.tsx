import { Amount, Button, EmptyState, Section, StatusBadge, Table } from "@openlinkos/livery";
import { useBackups } from "./useBackups.ts";

const states = {
  running: <StatusBadge status="info" label="进行中" />,
  done: <StatusBadge status="success" label="完成" />,
  failed: <StatusBadge status="danger" label="失败" />,
};

export function Backups() {
  const { backups, start } = useBackups();
  return (
    <Section
      title="备份"
      actions={
        <Button intent="primary" onPress={start}>
          备份 db-primary
        </Button>
      }
    >
      <Table
        label="备份"
        rows={backups}
        columns={[
          { id: "machine", label: "机器", cell: ({ machine }) => machine },
          { id: "state", label: "状态", cell: ({ state }) => states[state] },
          {
            id: "size",
            label: "大小",
            kind: "number",
            cell: ({ size }) => size && <Amount value={size} measure="bytes" />,
          },
        ]}
        empty={<EmptyState reason="nothing-yet" title="还没有备份" />}
      />
    </Section>
  );
}
