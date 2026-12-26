import { Button, ConfirmDialog, Dialog, IconButton, Menu } from "@openlinkos/livery";
import { useState } from "react";
import type { Example } from "../example.ts";

function RowActions() {
  const [asking, setAsking] = useState(false);
  return (
    <>
      api-gateway
      <Menu
        trigger={<IconButton icon="more" label="More actions for api-gateway" />}
        items={[
          { id: "settings", label: "Settings", icon: "settings", href: "/components/menu" },
          {
            id: "restart",
            label: "Restart",
            icon: "refresh",
            description: "Takes about a minute.",
            shortcut: "mod+r",
          },
          {
            id: "move",
            label: "Move to another project",
            icon: "move",
            disabled: true,
            description: "Only owners can do this.",
          },
          {
            id: "delete",
            label: "Delete",
            icon: "delete",
            intent: "danger",
            shortcut: "shift+delete",
            onPress: () => setAsking(true),
          },
        ]}
      />
      <ConfirmDialog
        title="Delete api-gateway?"
        description="Its 3 monitors and all their records are deleted. This cannot be undone."
        action="Delete machine"
        open={asking}
        onOpenChange={setAsking}
        onConfirm={() => {}}
      />
    </>
  );
}

const names = { name: "Name", region: "Region", load: "Load" };

function Columns() {
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const flip = (id: string) =>
    setHidden(hidden.includes(id) ? hidden.filter((other) => other !== id) : [...hidden, id]);
  return (
    <Menu
      trigger={<Button icon="table">Columns</Button>}
      items={[
        ...Object.entries(names).map(([id, label]) => ({
          id,
          label,
          group: "Shown",
          toggle: hidden.includes(id) ? ("off" as const) : ("on" as const),
          disabled: id === "name",
          description: id === "name" ? "Always shown." : undefined,
          onPress: () => flip(id),
        })),
        { id: "reset", label: "Reset to the usual ones", onPress: () => setHidden([]) },
      ]}
    />
  );
}

const many = Array.from({ length: 40 }, (_, index) => ({
  id: String(index),
  label: `worker-${index + 1}.eu-central-1.internal.example.com`,
}));

const chinese = [
  { id: "open", label: "打开数据库主节点的备份与恢复策略配置", icon: "settings" as const },
  { id: "delete", label: "删除", icon: "delete" as const, intent: "danger" as const },
];

export const examples: readonly Example[] = [
  { title: "In a row", Show: RowActions },
  { title: "Groups, turned on and off", Show: Columns },
  {
    title: "Many entries, Chinese, none",
    Show: () => (
      <>
        <Menu trigger={<Button>Many</Button>} items={many} />
        <Menu trigger={<Button>更多操作</Button>} items={chinese} />
        <Menu trigger={<Button>None</Button>} items={[]} />
      </>
    ),
  },
  {
    title: "In a dialog",
    Show: () => (
      <Dialog title="Edit api-gateway" trigger={<Button>Edit api-gateway</Button>}>
        <Menu trigger={<Button>More actions</Button>} items={chinese} />
      </Dialog>
    ),
  },
];
