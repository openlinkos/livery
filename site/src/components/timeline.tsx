import { Button, Code, Link, Timeline, type TimelineProps } from "@openlinkos/livery";
import { useState } from "react";
import { useOpened } from "../delivery/opened.ts";
import type { Example } from "../example.ts";
import ada from "./identity-ada.svg?no-inline";

const ago = (now: number, days: number, hour: number) =>
  new Date(new Date(now).setUTCHours(hour, 5, 0, 0) - days * 24 * 60 * 60_000).toISOString();

const eventsUntil = (now: number) =>
  [
    {
      id: "5",
      label: "Restart failed",
      at: ago(now, 0, 14),
      by: { label: "deploy-bot", kind: "agent" },
      status: "danger",
      description: (
        <>
          The port <Code>8080</Code> is in use.{" "}
          <Link href="/components/timeline">Open the log</Link>
        </>
      ),
      unread: true,
    },
    {
      id: "4",
      label: "Deployed v2.14.0",
      at: ago(now, 0, 9),
      by: { label: "Ada Lin", picture: ada },
      status: "success",
      href: "/components/timeline",
      unread: true,
    },
    {
      id: "3",
      label: "Disk almost full",
      at: ago(now, 1, 3),
      by: { label: "db-primary", kind: "machine" },
      status: "warning",
    },
    {
      id: "2",
      label: "Moved to the branch main",
      at: "2026-02-20T09:00:00Z",
      by: { label: "Grace Hopper" },
      icon: "branch",
    },
    { id: "1", label: "Created", at: "2026-02-19T16:41:00Z", by: { label: "Grace Hopper" } },
  ] as const satisfies TimelineProps["items"];

function Loading() {
  const events = eventsUntil(useOpened());
  const [items, setItems] = useState<TimelineProps["items"]>([]);
  const [busy, setBusy] = useState(true);
  return (
    <>
      <Timeline items={items} busy={busy} />
      <Button
        emphasis="quiet"
        onPress={() => {
          setItems(busy ? events : []);
          setBusy(!busy);
        }}
      >
        {busy ? "Let the entries come" : "Load again"}
      </Button>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "What happened to a machine",
    Show: () => <Timeline items={eventsUntil(useOpened())} />,
  },
  {
    title: "The steps of a piece of work",
    Show: () => (
      <Timeline
        items={[
          { id: "1", label: "Built", status: "success", at: "2026-03-01T13:50:00Z" },
          { id: "2", label: "Tested", status: "success", at: "2026-03-01T13:56:00Z" },
          { id: "3", label: "Being deployed", status: "info", at: "2026-03-01T13:58:00Z" },
          { id: "4", label: "Not checked yet" },
        ]}
      />
    ),
  },
  { title: "While the entries are loaded", Show: Loading },
  { title: "Nothing yet", Show: () => <Timeline items={[]} /> },
  {
    title: "Loading failed, with and without entries",
    Show: () => (
      <>
        <Timeline
          items={eventsUntil(useOpened()).slice(0, 2)}
          error="Newer entries could not be loaded."
          onRetry={() => {}}
        />
        <Timeline items={[]} error="The entries could not be loaded." onRetry={() => {}} />
      </>
    ),
  },
  {
    title: "Long words, and Chinese",
    Show: () => (
      <Timeline
        items={[
          {
            id: "1",
            label: "db-primary-eu-central-1a.internal.example.com 的备份策略已修改",
            at: "2026-03-01T14:05:00Z",
            by: { label: "Wiederherstellungsschlüsselverwaltung", kind: "agent" },
            description: "每天凌晨两点备份，保留三十天，异地再存一份。",
          },
          { id: "2", label: "已创建", at: "2026-02-19T16:41:00Z", by: { label: "周晓雨" } },
        ]}
      />
    ),
  },
];
