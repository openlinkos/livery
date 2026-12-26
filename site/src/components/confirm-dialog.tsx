import { Button, ConfirmDialog } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 1200));

const machines = Array.from({ length: 40 }, (_, index) => ({
  id: String(index),
  label: `worker-${index + 1}.eu-central-1.internal.example.com`,
}));

export const examples: readonly Example[] = [
  {
    title: "With what will be lost",
    Show: () => (
      <ConfirmDialog
        title="Delete api-gateway?"
        description="Everything it recorded is deleted as well. This cannot be undone."
        items={[
          { id: "monitors", label: "Monitors", count: 3 },
          { id: "records", label: "Records of the last 90 days", count: 129600 },
        ]}
        action="Delete machine"
        trigger={<Button intent="danger">Delete machine</Button>}
        onConfirm={wait}
      />
    ),
  },
  {
    title: "The name has to be typed",
    Show: () => (
      <ConfirmDialog
        title="Delete the project production?"
        description="12 people lose their access, and the public status page goes away."
        phrase="production"
        action="Delete project"
        trigger={<Button intent="danger">Delete project</Button>}
        onConfirm={wait}
      />
    ),
  },
  {
    title: "It does not work",
    Show: () => (
      <ConfirmDialog
        title="Revoke the key deploy-bot?"
        description="Programs that use it stop working at once."
        action="Revoke key"
        error="Two deployments still use it. Wait until they have finished."
        trigger={<Button intent="danger">Revoke key</Button>}
        onConfirm={wait}
      />
    ),
  },
  {
    title: "“Cancel” would be misread",
    Show: () => (
      <ConfirmDialog
        title="Cancel the subscription?"
        description="It ends on 31 March. Your data stays for 30 days after that."
        action="Cancel subscription"
        cancel="Keep subscription"
        trigger={<Button>Cancel subscription</Button>}
        onConfirm={wait}
      />
    ),
  },
  {
    title: "Many things, in Chinese",
    Show: () => (
      <ConfirmDialog
        title="删除分组“华东生产集群”？"
        description="分组里的 40 台机器会一起删除，删除后无法恢复。"
        items={machines}
        action="删除分组"
        cancel="保留分组"
        trigger={<Button intent="danger">删除分组</Button>}
        onConfirm={wait}
      />
    ),
  },
];
