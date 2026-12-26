import { LineChart } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const hour = 3_600_000;
const start = Date.parse("2026-03-01T00:00:00Z");
const at = (hours: number) => new Date(start + hours * hour).toISOString();

/** A course that looks measured and is the same every time. */
const course = (level: number, swing: number, seed: number, count = 97, step = 0.25) =>
  Array.from({ length: count }, (_, index) => ({
    at: at(index * step),
    value: Math.round(
      level +
        swing * Math.sin((index * step + seed) / 3.1) +
        swing * 0.4 * Math.sin(index * 1.9 + seed) +
        swing * 0.3 * Math.sin(index * 5.3 + seed * 2),
    ),
  }));

const frankfurt = course(420, 40, 1).map((point, index) =>
  index > 47 && index < 52 ? { ...point, value: null } : point,
);
const threeMinutes = [0, 1, 2, 3].map((minute) => ({
  at: at(9.2 + minute / 60),
  value: 400 + minute * 9,
}));

export const examples: readonly Example[] = [
  {
    title: "One series, with a limit, an event and a stretch",
    Show: () => (
      <LineChart
        label="Response time"
        unit="ms"
        series={[{ id: "fra", label: "Frankfurt", points: frankfurt }]}
        limits={[{ id: "alert", label: "Alert", value: 600, status: "danger" }]}
        events={[{ id: "v24", label: "Deployed v2.4", at: at(6.5) }]}
        stretches={[{ id: "out", label: "Outage", start: at(12), end: at(13), status: "danger" }]}
      />
    ),
  },
  {
    title: "Several series",
    Show: () => (
      <LineChart
        label="Response time by place"
        unit="ms"
        series={[
          { id: "fra", label: "Frankfurt", points: course(420, 40, 1) },
          { id: "sin", label: "Singapore", points: course(690, 60, 5) },
          { id: "sfo", label: "San Francisco", points: course(240, 30, 9) },
        ]}
      />
    ),
  },
  {
    title: "Amounts, up to what there is",
    Show: () => (
      <LineChart
        label="Memory in use"
        figures="amounts"
        measure="bytes"
        max={16e9}
        series={[
          {
            id: "used",
            label: "Used",
            points: course(9.6e9, 1.4e9, 2),
          },
        ]}
      />
    ),
  },
  {
    title: "Parts of a whole that are conditions",
    Show: () => (
      <LineChart
        label="Requests by outcome"
        figures="parts"
        unit="requests"
        series={[
          { id: "ok", label: "Answered", points: course(900, 200, 3), status: "success" },
          { id: "slow", label: "Slow", points: course(140, 40, 7), status: "warning" },
          { id: "failed", label: "Failed", points: course(60, 25, 4), status: "danger" },
        ]}
      />
    ),
  },
  {
    title: "Eight series: the last two are “Other”",
    Show: () => (
      <LineChart
        label="Load"
        measure="percent"
        max={100}
        series={["fra-1", "fra-2", "sin-1", "sin-2", "sfo-1", "sfo-2", "gru-1", "gru-2"].map(
          (id, index) => ({ id, label: id, points: course(12 + index * 10, 4, index * 3) }),
        )}
      />
    ),
  },
  {
    title: "A day that was asked for, with three minutes of data",
    Show: () => (
      <LineChart
        label="Response time"
        unit="ms"
        start={at(0)}
        end={at(24)}
        series={[{ id: "fra", label: "Frankfurt", points: threeMinutes }]}
      />
    ),
  },
  {
    title: "Loading for the first time, and loading again",
    Show: () => (
      <>
        <LineChart label="Load" series={[]} busy />
        <LineChart
          label="Load"
          measure="percent"
          series={[{ id: "a", label: "api-gateway", points: course(40, 9, 1) }]}
          busy
        />
      </>
    ),
  },
  {
    title: "Nothing to show, and what could not be loaded",
    Show: () => {
      const [failed, setFailed] = useState(true);
      return (
        <>
          <LineChart label="Load" series={[]} empty="The first check runs in a minute." />
          <LineChart
            label="Load"
            measure="percent"
            series={[{ id: "a", label: "api-gateway", points: course(40, 9, 1) }]}
            stale={failed}
            error={failed ? "The server did not answer. This is from 09:12." : ""}
            onRetry={() => setFailed(false)}
          />
        </>
      );
    },
  },
  {
    title: "Long names, and Chinese",
    Show: () => (
      <LineChart
        label="响应时间"
        unit="毫秒"
        series={[
          {
            id: "a",
            label: "db-primary-eu-central-1a.internal.example.com",
            points: course(420, 40, 1),
          },
          { id: "b", label: "数据库主节点的备份与恢复", points: course(300, 40, 4) },
        ]}
        limits={[{ id: "l", label: "告警阈值", value: 550, status: "warning" }]}
        events={[
          { id: "1", label: "部署新版本 v2.4", at: at(3) },
          { id: "2", label: "Wiederherstellungsschlüsselverwaltung", at: at(5) },
          { id: "3", label: "Restarted", at: at(23.5) },
        ]}
      />
    ),
  },
];
