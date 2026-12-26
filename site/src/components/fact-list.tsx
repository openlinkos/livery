import {
  Button,
  Code,
  FactList,
  Identity,
  IdentityGroup,
  Link,
  StatusBadge,
  Tag,
} from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const known = [
  { id: "status", label: "Status", value: <StatusBadge status="success" label="Up" /> },
  { id: "address", label: "Address", value: <Code copy>10.0.0.4</Code> },
  { id: "version", label: "Version", value: <Code>v2.14.0</Code> },
  { id: "owner", label: "Owner", value: <Identity label="Ada Lin" /> },
  {
    id: "cluster",
    label: "Cluster",
    value: <Link href="/components/fact-list">eu-central</Link>,
  },
  {
    id: "access",
    label: "Access",
    value: (
      <IdentityGroup
        items={[
          { id: "ada", label: "Ada Lin" },
          { id: "grace", label: "Grace Hopper" },
        ]}
      />
    ),
  },
  { id: "tags", label: "Tags", value: <Tag label="production" /> },
  { id: "sessions", label: "Open sessions", value: 0 },
  { id: "maintenance", label: "Next maintenance" },
];

function Loading() {
  const [busy, setBusy] = useState(true);
  return (
    <>
      <FactList
        busy={busy}
        items={known.map(({ id, label, value }) => ({ id, label, value: busy ? null : value }))}
      />
      <Button emphasis="quiet" onPress={() => setBusy(!busy)}>
        {busy ? "Let the values come" : "Load again"}
      </Button>
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "A machine", Show: () => <FactList items={known} /> },
  { title: "While the values are loaded", Show: Loading },
  {
    title: "Long names and values, and Chinese",
    Show: () => (
      <FactList
        items={[
          {
            id: "host",
            label: "Wiederherstellungsschlüsselverwaltung",
            value: "db-primary-eu-central-1a.internal.example.com",
          },
          { id: "note", label: "备注", value: "每天凌晨两点备份，保留三十天，异地再存一份" },
        ]}
      />
    ),
  },
];
