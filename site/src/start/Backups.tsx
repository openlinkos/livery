import { Amount, Button, EmptyState, Section, StatusBadge, Table } from "@openlinkos/livery";
import { useBackups } from "./useBackups.ts";

const states = {
  running: <StatusBadge status="info" label="Running" />,
  done: <StatusBadge status="success" label="Done" />,
  failed: <StatusBadge status="danger" label="Failed" />,
};

export function Backups() {
  const { backups, start } = useBackups();
  return (
    <Section
      title="Backups"
      actions={
        <Button intent="primary" onPress={start}>
          Back up db-primary
        </Button>
      }
    >
      <Table
        label="Backups"
        rows={backups}
        columns={[
          { id: "machine", label: "Machine", cell: ({ machine }) => machine },
          { id: "state", label: "Status", cell: ({ state }) => states[state] },
          {
            id: "size",
            label: "Size",
            kind: "number",
            cell: ({ size }) => size && <Amount value={size} measure="bytes" />,
          },
        ]}
        empty={<EmptyState reason="nothing-yet" title="No backups yet" />}
      />
    </Section>
  );
}
