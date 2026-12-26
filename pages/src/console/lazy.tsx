import { type ReactNode, use } from "react";
import type { LazyPageSet, ScreenProps } from "../page-set.ts";
import { Around } from "./around.tsx";
import { manifest, type ScreenId } from "./manifest.ts";
import type { Screens } from "./screens/screens.ts";

type PageOf<Id> = Id extends `${infer Page}.${string}` ? Page : Id;

const entry = () => import("./screens/entry.tsx");

const files: Readonly<Record<PageOf<ScreenId>, () => Promise<{ readonly screens: Screens }>>> = {
  account: () => import("./screens/account.tsx"),
  alerts: () => import("./screens/alerts.tsx"),
  areas: () => import("./screens/areas.tsx"),
  audit: () => import("./screens/audit.tsx"),
  channels: () => import("./screens/channels.tsx"),
  join: entry,
  machine: () => import("./screens/machine.tsx"),
  machines: () => import("./screens/machines.tsx"),
  monitor: () => import("./screens/monitor.tsx"),
  "monitor-form": () => import("./screens/monitor-form.tsx"),
  monitors: () => import("./screens/monitors.tsx"),
  overview: () => import("./screens/overview.tsx"),
  problem: () => import("./screens/problem.tsx"),
  reset: entry,
  run: () => import("./screens/run.tsx"),
  "run-form": () => import("./screens/run-form.tsx"),
  runs: () => import("./screens/runs.tsx"),
  settings: () => import("./screens/settings.tsx"),
  setup: entry,
  "sign-in": entry,
  team: () => import("./screens/team.tsx"),
  terminal: () => import("./screens/terminal.tsx"),
  vault: () => import("./screens/vault.tsx"),
  verify: entry,
};

async function find(screen: string): Promise<() => ReactNode> {
  const page = screen.split(".")[0] as PageOf<ScreenId>;
  const make = Object.hasOwn(files, page) && (await files[page]()).screens[screen as ScreenId];
  if (!make) throw new Error(`The console has no screen "${screen}".`);
  return make;
}

/** Each is loaded once. `use` needs the same promise every time. */
const found = new Map<string, ReturnType<typeof find>>();
function load(screen: string): ReturnType<typeof find> {
  const promise = found.get(screen) ?? find(screen);
  found.set(screen, promise);
  return promise;
}

const Show = ({ screen, locale }: ScreenProps) => (
  <Around locale={locale}>{use(load(screen))()}</Around>
);

export const consolePages: LazyPageSet = { manifest, Show, load };
