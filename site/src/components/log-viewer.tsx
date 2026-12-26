import { Button, IconButton, type LogLine, LogViewer } from "@openlinkos/livery";
import { useEffect, useState } from "react";
import type { Example } from "../example.ts";

const words: readonly Pick<LogLine, "text" | "status" | "source">[] = [
  { source: "api", text: "GET /v2/machines 200 in 12 ms" },
  { source: "api", text: "POST /v2/machines/web-01/restart 202 in 48 ms", status: "info" },
  { source: "worker", text: "backup of db-primary finished: 4.2 GB in 63 s", status: "success" },
  { source: "api", text: "slow query: 2.4 s, SELECT * FROM events ORDER BY at", status: "warning" },
  {
    source: "worker",
    text: "\u001B[31mcould not reach registry.example.com\u001B[0m\n  at connect (net.js:112)\n  at retry (pull.js:48)",
    status: "danger",
  },
  { source: "api", text: "GET /health 200 in 1 ms" },
  { source: "db", text: "checkpoint complete: wrote 1204 buffers (7.3%)" },
];
const start = Date.UTC(2026, 4, 4, 2, 0, 0);
const lineAt = (index: number): LogLine => ({
  id: String(index),
  at: new Date(start + index * 1370).toISOString(),
  text: "",
  ...words[index % words.length],
});
const linesTo = (count: number) => Array.from({ length: count }, (_, index) => lineAt(index));

function Live() {
  const [lines, setLines] = useState(() => linesTo(2000));
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setLines((lines) => [...lines, lineAt(lines.length)]), 400);
    return () => clearInterval(timer);
  }, [running]);
  return (
    <LogViewer
      label="Log of api-gateway"
      lines={lines}
      live
      actions={
        <>
          <IconButton icon="download" label="Save the log as a file" />
          <Button onPress={() => setRunning(!running)}>{running ? "Pause" : "Run"}</Button>
        </>
      }
    />
  );
}

export const examples: readonly Example[] = [
  { title: "Lines that keep coming", Show: Live },
  {
    title: "A finished job, with every status",
    Show: () => <LogViewer label="Log of the backup" lines={linesTo(7)} />,
  },
  {
    title: "A run that failed, open at its last line",
    Show: () => <LogViewer label="Log of the roll-out" startAt="last" lines={linesTo(200)} />,
  },
  { title: "Loading", Show: () => <LogViewer label="Log of the build" lines={[]} busy /> },
  {
    title: "Loading earlier lines, and a problem",
    Show: () => (
      <LogViewer
        label="Log of the build, broken off"
        lines={linesTo(4)}
        busy
        error="The connection to the machine was lost at 02:14."
        onRetry={() => {}}
      />
    ),
  },
  {
    title: "Nothing",
    Show: () => (
      <LogViewer label="Log of the job" lines={[]} empty="The job has not written anything yet." />
    ),
  },
  {
    title: "Long words and Chinese",
    Show: () => (
      <LogViewer
        label="数据库主节点的日志"
        lines={[
          {
            id: "1",
            at: "2026-05-04T02:00:00Z",
            source: "db-primary-eu-central-1a-replacement-2.internal.example.com",
            text: `token=${"Wiederherstellungsschlüsselverwaltung".repeat(6)}`,
          },
          {
            id: "2",
            at: "2026-05-04T02:00:01Z",
            status: "warning",
            text: "主节点的备份与恢复策略配置不完整，请检查保留时间和存储位置。",
          },
        ]}
      />
    ),
  },
];
