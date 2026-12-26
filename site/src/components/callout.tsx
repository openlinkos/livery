import { Button, Callout, Link } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const statuses = ["neutral", "info", "success", "warning", "danger"] as const;

function Hint() {
  const [there, setThere] = useState(true);
  if (!there) return <Button onPress={() => setThere(true)}>Show the hint again</Button>;
  return (
    <Callout onRemove={() => setThere(false)}>
      You can compare two machines: pick both and press Compare.
    </Callout>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Something to do, with the way to do it",
    Show: () => (
      <Callout
        status="warning"
        title="The certificate ends in 9 days"
        actions={
          <>
            <Button>Renew it now</Button>
            <Button emphasis="quiet">Remind me tomorrow</Button>
          </>
        }
        onRemove={() => {}}
      >
        After that, browsers refuse status.example.com.
      </Callout>
    ),
  },
  { title: "One that can be closed", Show: Hint },
  {
    title: "Every status",
    Show: () => (
      <>
        {statuses.map((status) => (
          <Callout key={status} status={status}>
            What is shown is from 14:02. <Link href="/components/callout">See why</Link>
          </Callout>
        ))}
      </>
    ),
  },
  {
    title: "Long and in Chinese",
    Show: () => (
      <Callout
        status="danger"
        title="数据库主节点 db-primary-eu-central-1a.internal.example.com 的备份没有完成"
        onRemove={() => {}}
      >
        磁盘空间不足，最近一次成功的备份是昨天 02:00。清理旧备份或扩大磁盘后，可以重新开始。
      </Callout>
    ),
  },
];
