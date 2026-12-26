import { StatusBadge } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "Every status, with words for a machine",
    Show: () => (
      <>
        <StatusBadge status="success" label="Up" />
        <StatusBadge status="info" label="Restarting" />
        <StatusBadge status="warning" label="Disk almost full" />
        <StatusBadge status="danger" label="Down" />
        <StatusBadge status="neutral" label="Paused" />
      </>
    ),
  },
  {
    title: "Long words, and Chinese",
    Show: () => (
      <>
        <StatusBadge
          status="warning"
          label="Certificate of db-primary-eu-central-1a.internal.example.com expires in 3 days"
        />
        <StatusBadge status="danger" label="无法连接" />
      </>
    ),
  },
];
