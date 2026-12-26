import { Button, Toasts, toast } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function Archive() {
  const [archived, setArchived] = useState(false);
  return (
    <Button
      disabled={archived}
      onPress={() => {
        setArchived(true);
        toast({
          title: "api-gateway archived",
          action: { label: "Undo", onPress: () => setArchived(false) },
        });
      }}
    >
      Archive api-gateway
    </Button>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Something that can be undone",
    Show: () => (
      <>
        <Archive />
        <Toasts />
      </>
    ),
  },
  {
    title: "The others",
    Show: () => (
      <>
        <Button onPress={() => toast({ title: "Settings of api-gateway saved" })}>Saved</Button>
        <Button
          onPress={() =>
            toast({
              title: "A new version is there",
              description: "It is used from the next start on.",
              status: "info",
            })
          }
        >
          Note
        </Button>
        <Button
          onPress={() =>
            toast({
              title: "Two disks are nearly full",
              description:
                "db-primary-eu-central-1a.internal.example.com 和备份节点的可用空间都低于十分之一。",
              status: "warning",
            })
          }
        >
          Warning
        </Button>
        <Button
          onPress={() =>
            toast({
              title: "worker-1 did not restart",
              status: "danger",
              action: { label: "Try again", onPress: () => {} },
            })
          }
        >
          Failure
        </Button>
      </>
    ),
  },
];
