import type { ReactNode } from "react";
import { AreasFrame, type AreasFrameProps } from "../areas-frame.tsx";
import { notices, openAlerts } from "../data/alerts.ts";
import { handhelds } from "../data/handhelds.ts";
import { machines } from "../data/machines.ts";
import { ines } from "../data/people.ts";
import { modules, workspaces } from "../data/workspace.ts";
import { HandheldsPage, type HandheldsPageProps } from "../pages/handhelds.tsx";
import { Account } from "./account.tsx";
import { overviewPage } from "./overview.tsx";
import type { Screens } from "./screens.ts";
import { nothing, works } from "./shared.tsx";

const inAreas = (
  page: ReactNode,
  { area, current, modules }: Pick<AreasFrameProps, "area" | "current" | "modules">,
) => (
  <AreasFrame
    {...(area && { area })}
    {...(current && { current })}
    {...(modules && { modules })}
    account={ines}
    workspaces={workspaces}
    openAlerts={openAlerts}
    notices={notices}
    machines={machines}
  >
    {page}
  </AreasFrame>
);

const depot = (props: Partial<HandheldsPageProps> = {}, frame?: Pick<AreasFrameProps, "modules">) =>
  inAreas(
    <HandheldsPage
      handhelds={handhelds}
      onPair={nothing}
      onFind={() => Promise.resolve("HH-1096")}
      onCommand={works}
      defaultFavorites={["h-9"]}
      {...props}
    />,
    { area: "depots", current: "handhelds", ...frame },
  );

export const screens = {
  areas: () => depot(),
  "areas.single-page": () => inAreas(overviewPage(), { area: "overview" }),
  "areas.none": () => inAreas(<Account />, {}),
  "areas.crowded": () => depot({}, { modules }),
  "areas.first-use": () => depot({ handhelds: [] }),
  "areas.loading": () => depot({ handhelds: [], busy: true }),
} satisfies Screens;
