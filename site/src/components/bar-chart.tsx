import { BarChart } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const hour = 3_600_000;
const start = Date.parse("2026-03-01T00:00:00Z");
const perHour = Array.from({ length: 24 }, (_, index) => ({
  id: String(index),
  start: new Date(start + index * hour).toISOString(),
  values: {
    people: Math.max(0, Math.round(30 * Math.sin((index - 5) / 4.2))),
    agents: Math.round(12 + 6 * Math.sin(index * 1.3)),
  },
}));
const perDay = [412, 380, 455, 397, 120, 98, 430].map((value, index) => ({
  id: String(index),
  start: `2026-03-0${index + 1}`,
  value,
}));

const sessions = [
  { id: "people", label: "People" },
  { id: "agents", label: "Agents" },
];

export const examples: readonly Example[] = [
  {
    title: "Things with a name",
    Show: () => (
      <BarChart
        label="Disk use by machine"
        measure="bytes"
        items={[
          { id: "db", label: "db-primary", value: 412e9 },
          { id: "reg", label: "registry", value: 268e9 },
          { id: "api", label: "api-gateway", value: 96e9 },
          { id: "edge", label: "edge-1", value: 12e9 },
          { id: "new", label: "edge-2", value: null },
        ]}
      />
    ),
  },
  {
    title: "Bars that lead to what they count",
    Show: () => (
      <>
        <BarChart
          label="Failed runs by team"
          items={[
            { id: "platform", label: "Platform", value: 41, href: "#platform" },
            { id: "tracking", label: "Tracking", value: 26, href: "#tracking" },
            { id: "billing", label: "Billing", value: 9, href: "#billing" },
            { id: "none", label: "Without a team", value: 3 },
          ]}
        />
        <BarChart
          label="Jobs per day"
          axis="time"
          items={perDay.map((day) => ({ ...day, href: `#${day.start}` }))}
        />
      </>
    ),
  },
  {
    title: "Intervals of time, divided into two parts",
    Show: () => (
      <BarChart
        label="Sessions per hour"
        axis="time"
        unit="sessions"
        series={sessions}
        items={perHour}
      />
    ),
  },
  {
    title: "Days",
    Show: () => <BarChart label="Jobs per day" axis="time" items={perDay} />,
  },
  {
    title: "Parts that are conditions",
    Show: () => (
      <BarChart
        label="Checks by outcome"
        series={[
          { id: "up", label: "Passed", status: "success" },
          { id: "slow", label: "Slow", status: "warning" },
          { id: "down", label: "Failed", status: "danger" },
        ]}
        items={[
          { id: "a", label: "Website", values: { up: 1380, slow: 48, down: 12 } },
          { id: "b", label: "API", values: { up: 1402, slow: 30, down: 8 } },
          { id: "c", label: "Mail", values: { up: 980, slow: 210, down: 250 } },
        ]}
      />
    ),
  },
  {
    title: "Amounts that are compared",
    Show: () => (
      <>
        <BarChart
          label="Traffic by machine"
          measure="bytes"
          figures="amounts"
          series={[
            { id: "in", label: "Received" },
            { id: "out", label: "Sent" },
          ]}
          items={[
            { id: "a", label: "edge-1", values: { in: 41e9, out: 122e9 } },
            { id: "b", label: "edge-2", values: { in: 38e9, out: 87e9 } },
          ]}
        />
        <BarChart
          label="Sessions per hour"
          axis="time"
          figures="amounts"
          series={sessions}
          items={perHour.slice(6, 18)}
        />
      </>
    ),
  },
  {
    title: "Below zero",
    Show: () => (
      <>
        <BarChart
          label="Change against last month"
          measure="percent"
          items={[
            { id: "a", label: "Traffic", value: 38 },
            { id: "b", label: "Cost", value: -12 },
            { id: "c", label: "Failures", value: -64 },
          ]}
        />
        <BarChart
          label="Change per day"
          axis="time"
          items={perDay.map((day) => ({ ...day, value: day.value - 330 }))}
        />
      </>
    ),
  },
  {
    title: "Loading, nothing to show, and what could not be loaded",
    Show: () => (
      <>
        <BarChart label="Jobs" items={[]} busy />
        <BarChart label="Jobs" items={[]} />
        <BarChart label="Jobs" items={[]} error="The server did not answer." onRetry={() => {}} />
      </>
    ),
  },
  {
    title: "Long names, and Chinese",
    Show: () => (
      <BarChart
        label="请求"
        items={[
          { id: "a", label: "db-primary-eu-central-1a.internal.example.com", value: 1_284_332 },
          { id: "b", label: "数据库主节点的备份与恢复策略配置", value: 802_110 },
          { id: "c", label: "Wiederherstellungsschlüsselverwaltung", value: 12 },
        ]}
      />
    ),
  },
];
