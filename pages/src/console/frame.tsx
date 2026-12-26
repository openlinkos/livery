import {
  AppShell,
  Button,
  CommandPalette,
  type CommandPaletteProps,
  IconButton,
  Link,
  Menu,
  NavList,
  ObjectSwitcher,
  Popover,
  Timeline,
} from "@openlinkos/livery";
import type { ReactNode } from "react";
import { useWords } from "./copy.ts";
import type { notices as someNotices } from "./data/alerts.ts";
import type { Machine } from "./data/machines.ts";
import type { Person } from "./data/people.ts";
import { frameWords } from "./words/shared.ts";

export type Area =
  | "overview"
  | "monitors"
  | "alerts"
  | "runs"
  | "machines"
  | "vault"
  | "team"
  | "channels"
  | "audit"
  | "settings";

interface FrameActionsProps {
  readonly account: Person;
  readonly notices: typeof someNotices;
  /** What the search finds beside the pages. */
  readonly machines: readonly Machine[];
  readonly defaultSearching?: boolean;
  readonly defaultNoticing?: boolean;
}

export interface ConsoleFrameProps extends FrameActionsProps {
  readonly children: ReactNode;
  /** The entry of the navigation that the page belongs to. */
  readonly area?: Area;
  readonly workspaces: Workspaces;
  readonly openAlerts: number;
}

type Workspaces = readonly { readonly id: string; readonly name: string }[];

/** Everything that the navigation leads to, in the order of the sidebar. */
export function usePages(openAlerts?: number) {
  const words = useWords(frameWords);
  return [
    { id: "overview", label: words.overview, href: "/", icon: "dashboard" },
    {
      id: "monitors",
      label: words.monitors,
      href: "/monitors",
      icon: "monitor",
      group: words.watching,
    },
    {
      id: "alerts",
      label: words.alerts,
      href: "/alerts",
      icon: "alert",
      group: words.watching,
      count: openAlerts,
    },
    { id: "runs", label: words.runs, href: "/runs", icon: "job", group: words.watching },
    {
      id: "machines",
      label: words.machines,
      href: "/machines",
      icon: "machine",
      group: words.access,
    },
    { id: "vault", label: words.vault, href: "/vault", icon: "vault", group: words.access },
    { id: "audit", label: words.audit, href: "/audit", icon: "history", group: words.access },
    { id: "team", label: words.team, href: "/team", icon: "people", group: words.workspaceGroup },
    {
      id: "channels",
      label: words.channels,
      href: "/channels",
      icon: "notification",
      group: words.workspaceGroup,
    },
    {
      id: "settings",
      label: words.settings,
      href: "/settings",
      icon: "settings",
      group: words.workspaceGroup,
    },
  ] as const;
}

/** Stands around the router of the product and stays while the pages change. */
export function ConsoleFrame({
  children,
  area,
  workspaces,
  openAlerts,
  ...actions
}: ConsoleFrameProps) {
  const words = useWords(frameWords);
  return (
    <AppShell
      brand={
        <Link href="/" emphasis="quiet">
          Tarnwick
        </Link>
      }
      sidebar={
        <>
          <Workspace workspaces={workspaces} />
          <NavList label={words.navigation} items={usePages(openAlerts)} current={area} />
        </>
      }
      actions={<FrameActions {...actions} />}
    >
      {children}
    </AppShell>
  );
}

/** Whose things one sees. Everything in the navigation depends on it. */
export function Workspace({ workspaces }: { readonly workspaces: Workspaces }) {
  const words = useWords(frameWords);
  return (
    <ObjectSwitcher
      label={words.workspace}
      defaultValue={workspaces[0]?.id ?? null}
      items={workspaces.map(({ id, name }) => ({ id, label: name, icon: "organization" }))}
      actions={
        <Button icon="add" emphasis="quiet" href="/setup">
          {words.newWorkspace}
        </Button>
      }
    />
  );
}

/** What is wanted on every page: the search, the notifications, the account. */
export function FrameActions({
  more = [],
  account,
  notices,
  machines,
  defaultSearching = false,
  defaultNoticing = false,
}: FrameActionsProps & {
  /** Pages that only some workspaces have. */
  readonly more?: CommandPaletteProps["items"];
}) {
  const words = useWords(frameWords);
  const pages = usePages();
  const unread = notices.filter((notice) => notice.unread).length;
  return (
    <>
      <CommandPalette
        trigger={<IconButton icon="search" label={words.search} />}
        placeholder={words.searchHint}
        defaultOpen={defaultSearching}
        items={[
          ...pages.map(({ id, label, href, icon }) => ({
            id: `page-${id}`,
            label,
            href,
            icon,
            group: words.pages,
          })),
          ...more.map((page) => ({ ...page, group: words.pages })),
          {
            id: "add-machine",
            label: words.addMachine,
            icon: "add",
            href: "/machines",
            group: words.actions,
          },
          {
            id: "add-monitor",
            label: words.addMonitor,
            icon: "add",
            href: "/monitors/new",
            group: words.actions,
          },
          ...machines.map(({ id, name, description, region }) => ({
            id,
            label: name,
            description: `${description}, ${region}`,
            href: `/machines/${id}`,
            icon: "machine" as const,
            group: words.machines,
          })),
        ]}
      />
      <Popover
        title={words.notifications}
        trigger={<IconButton icon="notification" label={words.notifications} count={unread} />}
        defaultOpen={defaultNoticing}
      >
        <Timeline
          items={notices.map(({ id, at, event, unread }) => ({
            id,
            at,
            label: words.notice[event],
            ...(event === "down" && { status: "danger" as const }),
            ...(unread && { unread }),
          }))}
        />
        <Link href="/alerts">{words.allNotifications}</Link>
      </Popover>
      <Menu
        trigger={<IconButton icon="person" label={words.account} />}
        items={[
          {
            id: "account",
            label: words.accountSettings,
            icon: "settings",
            href: "/account",
            group: account.name,
          },
          {
            id: "sign-out",
            label: words.signOut,
            icon: "sign-out",
            href: "/sign-in",
            group: account.name,
          },
        ]}
      />
    </>
  );
}
