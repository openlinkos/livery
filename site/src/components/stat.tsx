import { Stat } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const response = [380, 402, 395, 388, 640, 512, 430, 410, 398, 414];

export const examples: readonly Example[] = [
  {
    title: "A figure, its unit, and what it covers",
    Show: () => <Stat label="Average response" value={414} unit="ms" reference="Last 24 hours" />,
  },
  {
    title: "Compared with before, with its course",
    Show: () => (
      <>
        <Stat
          label="Average response"
          value={414}
          unit="ms"
          previous={380}
          reference="than the day before"
          trend={response}
        />
        <Stat
          label="Uptime"
          value={99.95}
          measure="percent"
          previous={99.99}
          reference="than in February"
        />
        <Stat label="Machines" value={12} previous={12} reference="since last week" />
      </>
    ),
  },
  {
    title: "Every kind of figure",
    Show: () => (
      <>
        <Stat label="Requests" value={1_284_332} reference="Today" />
        <Stat label="CPU" value={42.4} measure="percent" reference="Average of 4 cores" />
        <Stat label="Traffic" value={1_536_000_000} measure="bytes" reference="of 2 TB in March" />
        <Stat label="Backup" value={754} measure="seconds" reference="Longest this week" />
      </>
    ),
  },
  {
    title: "A figure that is good or bad news",
    Show: () => (
      <>
        <Stat
          label="Certificate"
          value={60}
          unit="days"
          status="success"
          reference="until 22 Feb"
        />
        <Stat label="Disk" value={91} measure="percent" status="warning" reference="of 500 GB" />
        <Stat label="Failed logins" value={214} status="danger" reference="Last hour" />
        <Stat label="Updates" value={3} status="info" reference="Ready to install" />
        <Stat label="Replicas" value={0} status="neutral" reference="Switched off" />
      </>
    ),
  },
  {
    title: "With an address the label leads to the details",
    Show: () => (
      <Stat label="Open incidents" value={2} reference="Since 09:12" href="#open-incidents" />
    ),
  },
  {
    title: "Loading for the first time, loading again, out of date, not known",
    Show: () => (
      <>
        <Stat label="Average response" value={null} reference="Last 24 hours" busy />
        <Stat label="Average response" value={414} unit="ms" reference="Last 24 hours" busy />
        <Stat label="Average response" value={414} unit="ms" reference="At 09:12" stale />
        <Stat label="Average response" value={null} unit="ms" reference="No check has run" />
      </>
    ),
  },
  {
    title: "Long words, and Chinese",
    Show: () => (
      <>
        <Stat
          label="Wiederherstellungsschlüsselverwaltung"
          value={1_284_332_991}
          unit="Schlüssel"
          reference="db-primary-eu-central-1a.internal.example.com"
        />
        <Stat
          label="平均响应时间"
          value={414}
          unit="毫秒"
          previous={380}
          reference="与前一天相比"
        />
      </>
    ),
  },
];
