// A long list ends with the sheet, and only the list scrolls: css/components/page.css.
import "@openlinkos/livery/base.css";
import "@openlinkos/livery-style-folio/style.css";
import {
  AppShell,
  BulkBar,
  FilterBar,
  LiveryProvider,
  Page,
  PageHeader,
  Pagination,
  Stack,
  Table,
} from "@openlinkos/livery";
import { settled } from "@openlinkos/livery-conformance";
import { style } from "@openlinkos/livery-style-folio";
import { Fragment, type ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

const rows = Array.from({ length: 60 }, (_, at) => ({ id: `booking-${at}` }));
const tools = (
  <FilterBar
    key="tools"
    label="Filter bookings"
    searchLabel="Search guests"
    defaultSearch=""
    items={[]}
    count={rows.length}
  />
);
const list = (
  <Table
    key="list"
    label="Bookings"
    rows={rows}
    columns={[{ id: "id", label: "Booking", cell: ({ id }) => id }]}
  />
);
const pages = <Pagination key="pages" label="Pages" count={600} pageSize={60} defaultPage={1} />;
const chosen = (count: number) => (
  <BulkBar
    key="chosen"
    count={count}
    onClear={() => {}}
    items={[{ id: "cancel", label: "Cancel", onPress: () => {} }]}
  />
);

/** What stands under the title, and how far the list ends above the edge of the window at most. */
const arrangements: readonly (readonly [name: string, parts: ReactNode, room: number])[] = [
  ["a list", [list], 8],
  ["a list with its tools", [tools, list], 8],
  ["a list where nothing is chosen", [tools, list, chosen(0)], 8],
  ["a list where something is chosen", [tools, list, chosen(3)], 90],
  ["a list with pages", [tools, list, pages], 80],
];
const places = [
  ["in the page", Fragment],
  ["in a Stack", Stack],
] as const;
const densities = ["comfortable", "compact"] as const;

const cases = arrangements.flatMap(([name, parts, room]) =>
  places.flatMap(([place, Around]) =>
    densities.map((density) => ({ name, parts, room, place, Around, density })),
  ),
);

test.each(cases)("$name $place ends with the sheet, $density", async (one) => {
  await page.viewport(1440, 900);
  await render(
    <LiveryProvider style={style} density={one.density}>
      <AppShell brand="Harbour Rooms" sidebar={null}>
        <Page header={<PageHeader title="Bookings" />}>
          <one.Around>{one.parts}</one.Around>
        </Page>
      </AppShell>
    </LiveryProvider>,
  );
  await settled();
  await vi.waitFor(() => {
    expect(document.documentElement.scrollHeight, "the window does not scroll").toBe(900);
    const table = document.querySelector('[data-livery="table"]')?.getBoundingClientRect();
    const room = 900 - (table?.bottom ?? 0);
    expect(room, "room below the list").toBeGreaterThanOrEqual(7.5);
    expect(room, "room below the list").toBeLessThanOrEqual(one.room + 0.5);
  });
});
