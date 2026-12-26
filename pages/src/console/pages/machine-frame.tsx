import {
  Breadcrumb,
  Button,
  ConfirmDialog,
  IconButton,
  Menu,
  Page,
  PageHeader,
  Tabs,
  Time,
} from "@openlinkos/livery";
import { type ReactNode, useState } from "react";
import { machineStatus } from "../conditions.ts";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import { machineWords } from "../words/machine.ts";
import { sharedWords } from "../words/shared.ts";

export type MachineAction = "restart" | "maintenance" | "rename" | "remove";

export interface MachineFrameProps {
  /** Known from the address, also before the machine is loaded. */
  readonly id: string;
  readonly machine: Machine | null;
  readonly tab: "overview" | "log" | "files" | "terminal";
  readonly onAct: (action: MachineAction) => void;
  readonly children: ReactNode;
}

/** The head that all pages of one machine have. */
export function MachineFrame({ id, machine, tab, onAct, children }: MachineFrameProps) {
  const words = useWords(machineWords);
  const shared = useWords(sharedWords);
  const base = `/machines/${id}`;
  const [removing, setRemoving] = useState(false);
  return (
    <Page
      width={tab === "terminal" ? "full" : "wide"}
      header={
        <PageHeader
          breadcrumb={
            <Breadcrumb items={[{ id: "machines", label: words.machines, href: "/machines" }]} />
          }
          icon="machine"
          title={machine?.name ?? id}
          statusLabel={machine ? shared.machine[machine.condition] : undefined}
          status={machine ? machineStatus[machine.condition] : undefined}
          description={
            machine && (
              <>
                {machine.description}
                {" · "}
                {words.lastSeen} <Time at={machine.seen} />
              </>
            )
          }
          actions={
            <>
              <Menu
                trigger={<IconButton icon="more" label={words.more} emphasis="normal" />}
                items={[
                  {
                    id: "restart",
                    label: words.restart,
                    icon: "refresh",
                    onPress: () => onAct("restart"),
                  },
                  {
                    id: "maintenance",
                    label: words.maintenance,
                    icon: "maintenance",
                    onPress: () => onAct("maintenance"),
                  },
                  {
                    id: "rename",
                    label: words.rename,
                    icon: "edit",
                    onPress: () => onAct("rename"),
                  },
                  {
                    id: "remove",
                    label: words.remove,
                    icon: "delete",
                    intent: "danger",
                    onPress: () => setRemoving(true),
                  },
                ]}
              />
              {tab !== "terminal" && (
                <Button
                  icon="terminal"
                  intent="primary"
                  href={`${base}/terminal`}
                  disabled={!machine || machine.condition === "offline"}
                >
                  {words.terminal}
                </Button>
              )}
            </>
          }
          tabs={
            <Tabs
              label={machine?.name ?? id}
              value={tab}
              items={[
                { id: "overview", label: words.tabs.overview, href: base },
                { id: "log", label: words.tabs.log, href: `${base}/log` },
                { id: "files", label: words.tabs.files, href: `${base}/files` },
                { id: "terminal", label: words.tabs.terminal, href: `${base}/terminal` },
              ]}
            />
          }
        />
      }
    >
      {children}
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title={words.removeTitle(machine?.name ?? id)}
        description={words.removeText}
        action={words.removeAction}
        onConfirm={() => onAct("remove")}
      />
    </Page>
  );
}
