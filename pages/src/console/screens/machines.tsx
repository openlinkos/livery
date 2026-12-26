import { ago, minutes } from "../data/clock.ts";
import { longNamed, machines } from "../data/machines.ts";
import { MachinesPage, type MachinesPageProps } from "../pages/machines.tsx";
import type { Screens } from "./screens.ts";
import { framed, nothing, works } from "./shared.tsx";

const machineList = (props: Partial<MachinesPageProps> = {}) =>
  framed(
    "machines",
    <MachinesPage
      machines={machines}
      onReload={nothing}
      onExport={nothing}
      onRestart={works}
      onMaintain={works}
      onRemove={nothing}
      {...props}
    />,
  );

const inShanghai = machines.filter(({ region }) => region === "上海").map(({ id }) => id);

export const screens = {
  machines: () => machineList(),
  "machines.selected": () =>
    machineList({ defaultFilters: { region: ["上海"] }, defaultSelected: inShanghai.slice(2, 14) }),
  "machines.removing": () =>
    machineList({
      defaultFilters: { region: ["上海"] },
      defaultSelected: inShanghai.slice(2, 14),
      defaultRemoving: true,
    }),
  "machines.adding": () =>
    machineList({
      newMachine: {
        command:
          "curl -fsSL https://get.example.com/agent | sh -s -- --workspace brindle --token tw_example_not_a_real_token_0000",
      },
    }),
  "machines.first-use": () => machineList({ machines: [] }),
  "machines.no-match": () => machineList({ defaultSearch: "gatway" }),
  "machines.loading": () => machineList({ machines: [], busy: true }),
  "machines.failed": () => machineList({ machines: [], failed: true }),
  "machines.stale": () => machineList({ staleSince: ago(minutes(6)) }),
  "machines.long-names": () => machineList({ machines: longNamed }),
} satisfies Screens;
