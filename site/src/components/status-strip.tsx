import { StatusStrip, Table } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const day = 86_400_000;
const end = Date.parse("2026-03-30T00:00:00Z");

const days = (count: number, conditions: Readonly<Record<number, readonly [string, string]>>) =>
  Array.from({ length: count }, (_, index) => {
    const [status = "success", label] = conditions[count - index] ?? [];
    return {
      id: String(index),
      start: new Date(end - (count - 1 - index) * day).toISOString().slice(0, 10),
      status: status as "success" | "warning" | "danger" | "neutral" | "info",
      ...(label && { label }),
    };
  });

const uptime = days(90, {
  3: ["warning", "slow for 40 minutes"],
  31: ["danger", "down for 2 hours"],
  32: ["danger", "down for 11 minutes"],
  60: ["neutral", "not checked during the move"],
  61: ["neutral", "not checked during the move"],
  75: ["info", "planned maintenance"],
});

const runs = Array.from({ length: 24 }, (_, index) => ({
  id: String(index),
  start: new Date(end + index * 3_600_000).toISOString(),
  status: index % 7 === 3 ? ("danger" as const) : ("success" as const),
}));

export const examples: readonly Example[] = [
  {
    title: "Ninety days",
    Show: () => <StatusStrip label="Uptime of api-gateway" items={uptime} />,
  },
  {
    title: "Strips that line up, one of a new service",
    Show: () => (
      <>
        <StatusStrip label="Uptime of api-gateway" slots={90} items={uptime} />
        <StatusStrip label="Uptime of registry" slots={90} items={uptime.slice(-12)} />
      </>
    ),
  },
  {
    title: "In a table, whose head says the period once",
    Show: () => (
      <Table
        label="Services"
        rows={[
          { id: "api-gateway", items: uptime.slice(-30) },
          { id: "registry", items: uptime.slice(-12) },
        ]}
        columns={[
          { id: "name", label: "Service", cell: ({ id }) => id },
          {
            id: "uptime",
            label: "Last 30 days",
            cell: ({ id, items }) => (
              <StatusStrip label={`Uptime of ${id}`} slots={30} items={items} />
            ),
          },
        ]}
      />
    ),
  },
  {
    title: "Hours",
    Show: () => <StatusStrip label="Runs of the backup" items={runs} />,
  },
  {
    title: "All statuses",
    Show: () => (
      <StatusStrip
        label="Checks"
        items={(["neutral", "success", "info", "warning", "danger"] as const).map(
          (status, index) => ({ id: status, start: `2026-03-0${index + 1}`, status }),
        )}
      />
    ),
  },
  {
    title: "Loading for the first time, loading again, nothing yet",
    Show: () => (
      <>
        <StatusStrip label="Uptime" items={[]} busy />
        <StatusStrip label="Uptime" items={uptime} busy />
        <StatusStrip label="Uptime" items={[]} empty="The first check runs in a minute." />
      </>
    ),
  },
];
