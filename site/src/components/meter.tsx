import { Meter } from "@openlinkos/livery";
import type { Example } from "../example.ts";

export const examples: readonly Example[] = [
  {
    title: "A percentage, and an amount of a limit",
    Show: () => (
      <>
        <Meter label="Processor of db-primary" value={42} />
        <Meter label="Disk of db-primary" value={38.4e9} max={64e9} measure="bytes" />
        <Meter
          label="Requests to the API"
          value={8412}
          max={10000}
          unit="requests"
          description="Starts again on March 1"
        />
      </>
    ),
  },
  {
    title: "With a status",
    Show: () => (
      <>
        {(["neutral", "info", "success", "warning", "danger"] as const).map((status, index) => (
          <Meter key={status} label={`Pool ${index + 1}`} value={20 + index * 19} status={status} />
        ))}
      </>
    ),
  },
  {
    title: "More than the limit, nothing, and almost nothing",
    Show: () => (
      <>
        <Meter label="Budget" value={70} max={64} unit="hours" status="danger" />
        <Meter label="Open incidents" value={0} max={10} />
        <Meter label="Volume" value={0.2} />
      </>
    ),
  },
  {
    title: "In a row that says what it is about",
    Show: () => (
      <>
        <Meter
          label="Memory of edge-1"
          labelPosition="hidden"
          value={3.1e9}
          max={8e9}
          measure="bytes"
        />
        <Meter
          label="Memory of edge-2"
          labelPosition="hidden"
          value={7.6e9}
          max={8e9}
          measure="bytes"
          status="danger"
        />
        <Meter
          label="Memory of edge-3"
          labelPosition="hidden"
          value={null}
          max={8e9}
          measure="bytes"
        />
      </>
    ),
  },
  {
    title: "Not known, loading for the first time, loading again, out of date",
    Show: () => (
      <>
        <Meter label="Not known" value={null} />
        <Meter label="Loading" value={null} busy />
        <Meter label="Loading again" value={42} busy />
        <Meter label="Out of date" value={42} stale />
      </>
    ),
  },
  {
    title: "Long names, and Chinese",
    Show: () => (
      <>
        <Meter
          label="db-primary-eu-central-1a.internal.example.com/var/lib/postgresql/data"
          value={412.5e9}
          max={500e9}
          measure="bytes"
          description="Wiederherstellungsschlüsselverwaltung und Aufbewahrungsfristen"
        />
        <Meter
          label="数据库主节点的磁盘"
          value={412.5e9}
          max={500e9}
          measure="bytes"
          description="预计 9 天后写满"
        />
      </>
    ),
  },
];
