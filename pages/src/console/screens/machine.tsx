import { hours } from "../data/clock.ts";
import { course, longNamed, type Machine, machines } from "../data/machines.ts";
import { monitors } from "../data/monitors.ts";
import { databaseLog, directories, files } from "../data/output.ts";
import { people } from "../data/people.ts";
import { MachineMissingPage, MachinePage } from "../pages/machine.tsx";
import { MachineFilesPage } from "../pages/machine-files.tsx";
import { MachineLogPage } from "../pages/machine-log.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing } from "./shared.tsx";

const [dbPrimary, scanGateway] = machines as [Machine, Machine];

/** The last six hours of a machine, a value every two minutes. */
function loadOf({ memory }: Machine) {
  const span = { from: hours(6), step: 120, count: 180 };
  const used = memory.used ?? memory.total * 0.62;
  return {
    cpu: course(21, { ...span, middle: 42, swing: 26, floor: 4, ceiling: 97 }),
    memory: course(22, { ...span, middle: used, swing: memory.total / 30 }),
    received: course(23, { ...span, middle: 28e6, swing: 16e6, floor: 1e6 }),
    sent: course(24, { ...span, middle: 14e6, swing: 9e6, floor: 1e6 }),
  };
}

const machinePage = (machine: Machine) =>
  framed(
    "machines",
    <MachinePage
      id={machine.id}
      machine={machine}
      courses={loadOf(machine)}
      monitors={monitors.slice(0, 3)}
      people={people.slice(0, 3)}
      onPeriodChange={nothing}
      onAct={nothing}
    />,
  );

const upload = [
  { file: new File([new Uint8Array(4_812_330)], "parcels-2026-02.csv"), done: 0.62 },
  { file: new File(["恢复步骤"], "恢复步骤（第二版）.txt"), done: 0.1 },
];

export const screens = {
  machine: () => machinePage(dbPrimary),
  "machine.log": () =>
    framed(
      "machines",
      <MachineLogPage
        machine={dbPrimary}
        lines={databaseLog}
        onLoadMore={nothing}
        onSave={nothing}
        onAct={nothing}
      />,
    ),
  "machine.files": () =>
    framed(
      "machines",
      <MachineFilesPage
        machine={dbPrimary}
        directories={directories}
        files={{ "var/backups": files }}
        defaultFolder="var/backups"
        sending={upload}
        onNewFolder={nothing}
        onDownload={nothing}
        onDelete={nothing}
        onAct={nothing}
      />,
    ),
  "machine.offline": () => machinePage(scanGateway),
  "machine.loading": () =>
    framed(
      "machines",
      <MachinePage
        id="db-primary"
        machine={null}
        monitors={[]}
        people={people.slice(0, 3)}
        onPeriodChange={nothing}
        onAct={nothing}
      />,
    ),
  "machine.long-names": () => machinePage(longNamed[1] ?? dbPrimary),
  "machine.not-found": () => framed("machines", <MachineMissingPage />),
} satisfies Screens;
