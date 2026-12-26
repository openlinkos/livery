import { Button, EmptyState, Link, Page } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";
import { Room } from "../room.tsx";

function Failed() {
  const [busy, setBusy] = useState(false);
  const [tries, setTries] = useState(0);
  if (tries === 2) {
    return (
      <div>
        <p>The machines are here now.</p>
        <Button onPress={() => setTries(0)}>Start again</Button>
      </div>
    );
  }
  return (
    <EmptyState
      reason="failed"
      title="The machines could not be loaded"
      description={
        tries === 0
          ? "The server did not answer within 30 seconds."
          : "It did not answer the second time either."
      }
      busy={busy}
      onRetry={() => {
        setBusy(true);
        setTimeout(() => {
          setBusy(false);
          setTries(tries + 1);
        }, 1000);
      }}
      actions={
        <Button emphasis="quiet" href="/components/live-indicator">
          See the status
        </Button>
      }
    />
  );
}

export const examples: readonly Example[] = [
  {
    title: "Nothing yet",
    Show: () => (
      <EmptyState
        reason="nothing-yet"
        icon="machine"
        title="No machines yet"
        description="Connect a machine to see its load and to restart it from here."
        actions={<Button intent="primary">Connect a machine</Button>}
      />
    ),
  },
  {
    title: "Nothing matches",
    Show: () => (
      <EmptyState
        reason="no-match"
        title="No machine matches “gatway”"
        actions={<Button>Clear the search</Button>}
      />
    ),
  },
  { title: "Failed. The second try works", Show: Failed },
  {
    title: "No access",
    Show: () => (
      <EmptyState
        reason="no-access"
        title="You cannot see the machines of this project"
        description={
          <>
            The owners of the project can add you.{" "}
            <Link href="/components/empty-state">See who they are</Link>
          </>
        }
      />
    ),
  },
  {
    title: "Alone on a page: its title is that of the page",
    Show: () => (
      <Room>
        <Page>
          <EmptyState
            reason="not-found"
            title="There is no machine web-fra-9999"
            description="It may have been removed."
            actions={<Button href="/components/empty-state">All machines</Button>}
          />
        </Page>
      </Room>
    ),
  },
  {
    title: "Not found, long and in Chinese",
    Show: () => (
      <EmptyState
        reason="not-found"
        title="找不到机器 db-primary-eu-central-1a.internal.example.com"
        description="它可能已被删除，或者地址有误。可以回到机器列表，按名称或标签查找。"
        actions={<Button href="/components/empty-state">查看全部机器</Button>}
      />
    ),
  },
];
