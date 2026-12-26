import { AppShell, Link, NavList } from "@openlinkos/livery";
import { useWords } from "./copy.ts";
import type { Module } from "./data/workspace.ts";
import { type ConsoleFrameProps, FrameActions, usePages, Workspace } from "./frame.tsx";
import { areasWords } from "./words/areas.ts";

export type Part = "overview" | "watching" | "access" | "depots" | "team" | "audit" | "settings";

export interface AreasFrameProps extends Omit<ConsoleFrameProps, "area"> {
  /** The area that the page belongs to, or none: the account belongs to nobody's work. */
  readonly area?: Part | Module;
  /** The entry of the sidebar that the page belongs to. */
  readonly current?: string;
  /** What this workspace has switched on beside the usual areas. */
  readonly modules?: readonly Module[];
}

/**
 * The same product for a workspace whose people each use another part of it: whoever hands out
 * scanners in a depot never sees a monitor. The areas are in the bar, the pages of one beside the page.
 */
export function AreasFrame({
  children,
  area,
  current,
  modules = [],
  workspaces,
  openAlerts,
  ...actions
}: AreasFrameProps) {
  const words = useWords(areasWords);
  const pages = usePages(openAlerts);
  const some = (...ids: readonly string[]) =>
    pages
      .filter(({ id }) => ids.includes(id))
      .map(({ id, label, href, icon, ...page }) => ({
        id,
        label,
        href,
        icon,
        ...("count" in page && { count: page.count }),
      }));

  // An area that is one page has no sidebar.
  const inside: Partial<Record<Part | Module, ReturnType<typeof some>>> = {
    watching: some("monitors", "alerts", "runs", "channels"),
    access: some("machines", "vault"),
  };
  const devices = words.devices;
  const building = words.building;
  const depots = [
    { id: "handhelds", label: words.handhelds, href: "/depots", icon: "phone", group: devices },
    {
      id: "commands",
      label: words.commands,
      href: "/depots/commands",
      icon: "command",
      group: devices,
    },
    { id: "sites", label: words.sites, href: "/depots/sites", icon: "location", group: building },
    { id: "doors", label: words.doors, href: "/depots/doors", icon: "lock", group: building },
    {
      id: "emergency",
      label: words.emergency,
      href: "/depots/emergency",
      icon: "emergency",
      group: building,
    },
  ] as const;
  const sidebar = area === "depots" ? depots : area && inside[area];
  const everybody = [
    { id: "overview", label: words.overview, href: "/" },
    { id: "watching", label: words.watching, href: "/monitors", count: openAlerts },
    { id: "access", label: words.access, href: "/machines" },
    { id: "depots", label: words.depots, href: "/depots" },
    ...modules.map((id) => ({ id, label: words.modules[id], href: `/${id}` })),
  ];
  const administration = [
    { id: "team", label: words.team, href: "/team" },
    { id: "audit", label: words.audit, href: "/audit" },
    { id: "settings", label: words.settings, href: "/settings" },
  ].map((entry) => ({ ...entry, group: words.administration }));

  return (
    <AppShell
      brand={
        <Link href="/" emphasis="quiet">
          Tarnwick
        </Link>
      }
      areas={
        <>
          <Workspace workspaces={workspaces} />
          <NavList label={words.areas} items={[...everybody, ...administration]} current={area} />
        </>
      }
      sidebar={
        sidebar && (
          <NavList
            label={everybody.find(({ id }) => id === area)?.label ?? words.areas}
            items={sidebar}
            current={current}
          />
        )
      }
      actions={<FrameActions {...actions} more={depots} />}
    >
      {children}
    </AppShell>
  );
}
