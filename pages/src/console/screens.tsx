import type { ReactNode } from "react";
import type { ScreenId } from "./manifest.ts";
import { screens as account } from "./screens/account.tsx";
import { screens as alerts } from "./screens/alerts.tsx";
import { screens as areas } from "./screens/areas.tsx";
import { screens as audit } from "./screens/audit.tsx";
import { screens as channels } from "./screens/channels.tsx";
import { screens as entry } from "./screens/entry.tsx";
import { screens as machine } from "./screens/machine.tsx";
import { screens as machines } from "./screens/machines.tsx";
import { screens as monitor } from "./screens/monitor.tsx";
import { screens as monitorForm } from "./screens/monitor-form.tsx";
import { screens as monitors } from "./screens/monitors.tsx";
import { screens as overview } from "./screens/overview.tsx";
import { screens as problem } from "./screens/problem.tsx";
import { screens as run } from "./screens/run.tsx";
import { screens as runForm } from "./screens/run-form.tsx";
import { screens as runs } from "./screens/runs.tsx";
import { screens as settings } from "./screens/settings.tsx";
import { screens as team } from "./screens/team.tsx";
import { screens as terminal } from "./screens/terminal.tsx";
import { screens as vault } from "./screens/vault.tsx";

/** What each screen of the manifest shows. */
export const screens: Readonly<Record<ScreenId, () => ReactNode>> = {
  ...overview,
  ...machines,
  ...machine,
  ...monitors,
  ...monitor,
  ...alerts,
  ...monitorForm,
  ...runs,
  ...runForm,
  ...run,
  ...terminal,
  ...vault,
  ...audit,
  ...team,
  ...channels,
  ...settings,
  ...account,
  ...areas,
  ...entry,
  ...problem,
};
