import { AppShell, NavList, Page } from "@openlinkos/livery";
import type { Example } from "../example.ts";

const address = "/components/nav-list";
const items = [
  { id: "overview", label: "Overview", href: address, icon: "home" },
  { id: "machines", label: "Machines", href: address, icon: "machine", group: "Infrastructure" },
  { id: "networks", label: "Networks", href: address, icon: "network", group: "Infrastructure" },
  { id: "alerts", label: "Alerts", href: address, icon: "alert", count: 3, group: "Response" },
  { id: "log", label: "Audit log", href: address, group: "Response" },
] as const;

const long = [
  {
    id: "keys",
    label: "Wiederherstellungsschlüsselverwaltung",
    href: address,
    icon: "key",
    count: 12000,
    group: "Zugangsdaten und Berechtigungen",
  },
  { id: "machines", label: "虚拟机", href: address, icon: "machine", group: "基础设施" },
  { id: "alerts", label: "告警", href: address, icon: "alert", count: 3, group: "响应" },
] as const;

const many = [
  { id: "fleet", label: "Fleet", href: address },
  { id: "access", label: "Access", href: address, count: 2 },
  { id: "networks", label: "Networks", href: address },
  { id: "storage", label: "Storage", href: address },
  { id: "backups", label: "Backups", href: address },
  { id: "logs", label: "Logs", href: address },
  { id: "certificates", label: "Certificates", href: address },
  { id: "people", label: "People", href: address, group: "Administration" },
  { id: "billing", label: "Billing", href: address, count: 1, group: "Administration" },
  { id: "quotas", label: "Quotas", href: address, group: "Administration" },
] as const;

export const examples: readonly Example[] = [
  {
    title: "In groups, with icons, a count and a current entry",
    Show: () => <NavList label="Product" items={items} current="machines" />,
  },
  {
    title: "Groups that can be closed",
    Show: () => <NavList label="Product, by group" items={items} current="alerts" collapsible />,
  },
  {
    title: "Without groups, and nothing for no entries",
    Show: () => (
      <>
        <NavList
          label="Settings"
          current="general"
          items={[
            { id: "general", label: "General", href: address },
            { id: "security", label: "Security", href: address },
          ]}
        />
        <NavList label="Nothing" items={[]} />
      </>
    ),
  },
  {
    title: "A row for the areas of a product, with a button for those that have no room",
    Show: () => (
      <div style={{ flex: "1 1 100%", minInlineSize: 0, blockSize: 160, overflow: "auto" }}>
        <AppShell brand="Beacon" areas={<NavList label="Areas" items={many} current="quotas" />}>
          <Page>12 of 40 machines</Page>
        </AppShell>
      </div>
    ),
  },
  {
    title: "Long words in little room, and Chinese",
    Show: () => (
      <div style={{ inlineSize: 200 }}>
        <NavList label="In little room" items={long} current="keys" collapsible />
      </div>
    ),
  },
];
