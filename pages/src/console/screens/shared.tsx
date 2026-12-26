// What the screens of several pages need.

import { type ReactNode, useEffect } from "react";
import { notices, openAlerts } from "../data/alerts.ts";
import { machines } from "../data/machines.ts";
import { ines } from "../data/people.ts";
import { workspaces } from "../data/workspace.ts";
import { type Area, ConsoleFrame, type ConsoleFrameProps } from "../frame.tsx";

export const nothing = () => {};

/** For what a page only calls done when it is. */
export const works = () => Promise.resolve(true);

export const framed = (
  area: Area | undefined,
  page: ReactNode,
  extra?: Partial<ConsoleFrameProps>,
) => (
  <ConsoleFrame
    {...(area && { area })}
    account={ines}
    workspaces={workspaces}
    openAlerts={openAlerts}
    notices={notices}
    machines={machines}
    {...extra}
  >
    {page}
  </ConsoleFrame>
);

/** Sends the form of a page as a person would, so that its own words about mistakes are seen. */
export function Sent({ children }: { readonly children: ReactNode }) {
  useEffect(() => {
    document.querySelector<HTMLFormElement>("main form")?.requestSubmit();
  }, []);
  return children;
}
