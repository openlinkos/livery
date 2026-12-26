import { IconButton, LogViewer } from "@openlinkos/livery";
import { useWords } from "../copy.ts";
import type { Machine } from "../data/machines.ts";
import type { Line } from "../data/output.ts";
import { machineWords } from "../words/machine.ts";
import { type MachineAction, MachineFrame } from "./machine-frame.tsx";

export interface MachineLogPageProps {
  readonly machine: Machine;
  readonly lines: readonly Line[];
  readonly onLoadMore: () => void;
  readonly onSave: () => void;
  readonly onAct: (action: MachineAction) => void;
}

export function MachineLogPage(props: MachineLogPageProps) {
  const { machine, lines, onLoadMore, onSave, onAct } = props;
  const words = useWords(machineWords);
  return (
    <MachineFrame id={machine.id} machine={machine} tab="log" onAct={onAct}>
      <LogViewer
        label={words.logOf(machine.name)}
        lines={lines}
        live
        onLoadMore={onLoadMore}
        actions={<IconButton icon="download" label={words.logSave} onPress={onSave} />}
      />
    </MachineFrame>
  );
}
