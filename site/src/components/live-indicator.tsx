import { Button, LiveIndicator } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

const longAgo = "2026-03-01T14:02:00Z";

function Connection() {
  const [lost, setLost] = useState<string>();
  const [busy, setBusy] = useState(false);
  return (
    <>
      <LiveIndicator
        stale={lost !== undefined}
        busy={busy}
        since={lost}
        onRetry={() => {
          setBusy(true);
          setTimeout(() => {
            setBusy(false);
            setLost(undefined);
          }, 1500);
        }}
      />
      <Button onPress={() => setLost(new Date().toISOString())}>Pull the plug</Button>
    </>
  );
}

export const examples: readonly Example[] = [
  { title: "Lose the connection and get it back", Show: Connection },
  { title: "Live", Show: () => <LiveIndicator /> },
  { title: "Connecting for the first time", Show: () => <LiveIndicator busy /> },
  {
    title: "Lost some days ago",
    Show: () => <LiveIndicator stale since={longAgo} onRetry={() => {}} />,
  },
  {
    title: "Connecting again",
    Show: () => <LiveIndicator stale busy since={longAgo} onRetry={() => {}} />,
  },
];
