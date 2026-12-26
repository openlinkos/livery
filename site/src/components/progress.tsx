import { Button, Progress } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Import() {
  const [done, setDone] = useState<number | null>(null);
  return (
    <>
      <Progress
        label="Import"
        value={done}
        max={12}
        unit="files"
        description={done === null ? "Counting files" : `customers-${done}.csv`}
      />
      <Button onPress={() => setDone(done === null ? 0 : done >= 12 ? null : done + 3)}>
        Go on
      </Button>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "How far it is",
    Show: () => (
      <>
        <Progress
          label="Backup of db-primary"
          value={38.4e9}
          max={64e9}
          measure="bytes"
          description="About 2 minutes left"
        />
        <Progress label="Upload of backup.tar" value={72} />
      </>
    ),
  },
  { title: "Not known at first", Show: Import },
  {
    title: "Finished, and stopped",
    Show: () => (
      <>
        <Progress label="Migration" value={12} max={12} unit="tables" status="success" />
        <Progress
          label="Migration"
          value={7}
          max={12}
          unit="tables"
          status="danger"
          description="The table “orders” is locked."
        />
      </>
    ),
  },
  {
    title: "In a row that says what it is about",
    Show: () => (
      <>
        <Progress label="photo.jpg" labelPosition="hidden" value={64} />
        <Progress label="video.mp4" labelPosition="hidden" value={null} />
      </>
    ),
  },
  {
    title: "Long names, and Chinese",
    Show: () => (
      <>
        <Progress
          label="db-primary-eu-central-1a.internal.example.com/var/lib/postgresql/data"
          value={3}
          max={1284}
          unit="Wiederherstellungspunkte"
        />
        <Progress label="数据库主节点的备份" value={42} description="大约还需 2 分钟" />
      </>
    ),
  },
];
