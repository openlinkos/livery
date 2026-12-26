import {
  AppShell,
  Button,
  IconButton,
  Link,
  NavList,
  Page,
  PageHeader,
  Section,
} from "@openlinkos/livery";
import { type ReactNode, useState } from "react";
import type { Example } from "../example.ts";

const href = "/components/app-shell";
const items = [
  { id: "overview", label: "Overview", href, icon: "home" },
  { id: "machines", label: "Machines", href, icon: "machine", group: "Infrastructure" },
  { id: "networks", label: "Networks", href, icon: "network", group: "Infrastructure" },
  { id: "alerts", label: "Alerts", href, icon: "alert", count: 3, group: "Response" },
] as const;

const areas = [
  { id: "fleet", label: "Fleet", href },
  { id: "access", label: "Access", href, count: 2 },
  { id: "logs", label: "Logs", href },
  { id: "people", label: "People", href, group: "Administration" },
  { id: "billing", label: "Billing", href, group: "Administration" },
] as const;

const brand = (
  <Link href={href} emphasis="quiet">
    Beacon
  </Link>
);

const actions = (
  <>
    <IconButton icon="search" label="Search" emphasis="quiet" />
    <IconButton icon="notification" label="Notifications" emphasis="quiet" />
    <IconButton icon="person" label="Account" emphasis="quiet" />
  </>
);

/** Stands for the window, which the frame fills in a product. */
const Window = ({ children }: { children: ReactNode }) => (
  <div style={{ flex: "1 1 100%", minInlineSize: 0, blockSize: 480, overflow: "auto" }}>
    {children}
  </div>
);

function Kept() {
  const [collapsed, setCollapsed] = useState(true);
  return (
    <>
      <Window>
        <AppShell
          brand={brand}
          sidebar={<NavList label="Kept by the page" items={items} />}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
        >
          <Page>{collapsed ? "The sidebar is put away." : "The sidebar is there."}</Page>
        </AppShell>
      </Window>
      <Button onPress={() => setCollapsed(!collapsed)}>Change it from the page</Button>
    </>
  );
}

export const examples: readonly Example[] = [
  {
    title: "Everything. Below 64rem the navigation opens in a drawer",
    Show: () => (
      <Window>
        <AppShell
          brand={brand}
          sidebar={<NavList label="Product" items={items} current="machines" />}
          actions={actions}
        >
          <Page header={<PageHeader title="Machines" description="12 machines, 3 offline" />}>
            <Section title="Offline">edge-fra, edge-sg and build-runner.</Section>
            <Section title="Online">9 machines.</Section>
          </Page>
        </AppShell>
      </Window>
    ),
  },
  {
    title: "Areas, for a product in which different people use different parts",
    Show: () => (
      <Window>
        <AppShell
          brand={brand}
          areas={<NavList label="Areas" items={areas} current="access" />}
          sidebar={
            <NavList
              label="Access"
              current="requests"
              items={[
                { id: "requests", label: "Requests", href, icon: "message", count: 2 },
                { id: "grants", label: "Grants", href, icon: "key" },
                { id: "emergency", label: "Emergency", href, icon: "emergency" },
              ]}
            />
          }
          actions={actions}
        >
          <Page header={<PageHeader title="Requests" />}>
            Two people are waiting for an answer.
          </Page>
        </AppShell>
      </Window>
    ),
  },
  { title: "The page keeps whether the sidebar is there", Show: Kept },
  {
    title: "Without a navigation, with long words and Chinese",
    Show: () => (
      <Window>
        <AppShell brand="Wiederherstellungsschlüsselverwaltung 数据库" actions={actions}>
          <Page width="narrow" header={<PageHeader title="设置" />}>
            还没有任何虚拟机。
          </Page>
        </AppShell>
      </Window>
    ),
  },
];
