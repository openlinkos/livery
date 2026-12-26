import {
  Button,
  EmptyState,
  Inline,
  ListDetail,
  Section,
  StatusBadge,
  Table,
} from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const alerts = [
  { id: "depot-sync", what: "Does not answer", since: "11 minutes" },
  { id: "db-primary", what: "Disk almost full", since: "2 hours" },
  { id: "customer-portal", what: "Answers slowly", since: "5 hours" },
];

function Queue({ first }: { readonly first?: string }) {
  const [open, setOpen] = useState(first);
  const alert = alerts.find(({ id }) => id === open);
  return (
    <ListDetail
      label={`Alert of ${open}`}
      onClose={() => setOpen(undefined)}
      empty={<EmptyState reason="nothing-yet" title="No alert is picked" />}
      detail={
        alert && (
          <Section
            title={alert.id}
            description={`${alert.what} for ${alert.since}.`}
            actions={<Button intent="primary">Take it on</Button>}
          >
            <Inline>
              <StatusBadge status="danger" label="Open" />
            </Inline>
          </Section>
        )
      }
    >
      <Table
        label="Alerts"
        rows={alerts}
        currentRow={open}
        onRowPress={({ id }) => setOpen(id)}
        columns={[
          { id: "name", label: "Name", cell: ({ id }) => id },
          { id: "what", label: "What", cell: ({ what }) => what },
        ]}
      />
    </ListDetail>
  );
}

export const examples: readonly Example[] = [
  { title: "With an entry picked", Show: () => <Queue first="depot-sync" /> },
  { title: "With nothing picked", Show: () => <Queue /> },
];
