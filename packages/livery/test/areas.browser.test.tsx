import "@openlinkos/livery/base.css";
import { AppShell, LiveryProvider, NavList } from "@openlinkos/livery";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { withoutRoom } from "../dist/components/nav-list/room.js";

const areas = ["Overview", "Fleet", "Access", "Vault", "People", "Audit", "Settings"].map(
  (label, index) => ({
    id: label,
    label,
    href: `#${label}`,
    ...(index > 3 && { group: "Administration" }),
  }),
);
const pages = (area: string) =>
  Array.from({ length: 60 }, (_, index) => ({
    id: `${area} ${index}`,
    label: `${area} ${index}`,
    href: `#${area}-${index}`,
  }));

const Product = ({ area, current }: { readonly area: string; readonly current: string }) => (
  <LiveryProvider>
    <AppShell
      brand="Beacon"
      areas={<NavList label="Areas" items={areas} current={area} />}
      sidebar={<NavList label={area} items={pages(area)} current={current} />}
    >
      {current}
    </AppShell>
  </LiveryProvider>
);

const shown = () =>
  [...document.querySelectorAll("[data-livery='app-shell.areas'] a")]
    .filter((entry) => entry.checkVisibility())
    .map(({ textContent }) => textContent);

/** The words get a width of their own, so that no font decides what has room. */
const wide = (width: number) => `[data-livery='nav-list.label'] { inline-size: ${width}px }`;

/** The button for the others is fetched, and that takes as long as it takes. */
const fetched = { timeout: 10_000 };

beforeEach(() => page.viewport(1280, 800));

// The first one here, because the button for the others is fetched once and then is there.
test("no word is cut in two while the button for the others is on its way", async () => {
  const many = Array.from({ length: 60 }, (_, index) => ({
    id: String(index),
    label: `Area ${index + 1}`,
    href: `#area-${index + 1}`,
  }));
  const seen: { readonly hasButton: boolean; readonly cut: number }[] = [];
  let frame = 0;
  const look = () => {
    frame = requestAnimationFrame(look);
    const row = document.querySelector("[data-livery='nav-list']")?.getBoundingClientRect();
    if (!row) return;
    const entries = [...document.querySelectorAll("[data-livery='app-shell.areas'] a")];
    seen.push({
      hasButton: document.querySelector("[data-livery='nav-list.more']") !== null,
      cut: entries.filter(
        (entry) => entry.checkVisibility() && entry.getBoundingClientRect().right > row.right + 1,
      ).length,
    });
  };
  look();
  try {
    await render(
      <LiveryProvider>
        <AppShell brand="Beacon" areas={<NavList label="Areas" items={many} current="0" />}>
          Overview
        </AppShell>
      </LiveryProvider>,
    );
    await expect.poll(() => seen.at(-1)?.hasButton, fetched).toBe(true);
  } finally {
    cancelAnimationFrame(frame);
  }
  expect(seen.some(({ hasButton }) => !hasButton)).toBe(true);
  expect(Math.max(...seen.map(({ cut }) => cut))).toBe(0);
});

test("the marks of the area and of the page go their ways at the same time", async () => {
  const lists = (area: string, current: string) => (
    <LiveryProvider>
      <AppShell
        brand="Beacon"
        areas={<NavList label="Areas" items={areas} current={area} />}
        sidebar={<NavList label="Pages" items={pages("Page")} current={current} />}
      >
        {current}
      </AppShell>
    </LiveryProvider>
  );
  const marked = new Set<string | null>();
  const { rerender } = await render(lists("Fleet", "Page 1"));
  const observer = new MutationObserver((records) => {
    for (const { target } of records) {
      if (target instanceof Element && target.hasAttribute("data-selecting")) {
        marked.add(target.textContent);
      }
    }
  });
  observer.observe(document.body, { subtree: true, attributeFilter: ["data-selecting"] });
  await rerender(lists("Access", "Page 3"));
  await expect.poll(() => [...marked].sort()).toEqual(["Access", "Page 3"]);
  observer.disconnect();
});

test("the entries that have room follow the window, and the current one never goes", async () => {
  await page.viewport(1040, 800);
  const buttons = () => document.querySelectorAll("[data-livery='nav-list.more']").length;
  const words = document.createElement("style");
  words.textContent = wide(60);
  document.head.append(words);
  try {
    await render(<Product area="Settings" current="Settings 1" />);
    await expect.poll(shown).toEqual(areas.map(({ label }) => label));
    // As if a wider font had come.
    words.textContent = wide(160);
    await expect.poll(buttons, fetched).toBe(1);
    expect(shown().length).toBeLessThan(areas.length);
    expect(shown().at(-1)).toBe("Settings");
    words.textContent = wide(60);
    await expect.poll(shown).toEqual(areas.map(({ label }) => label));
    expect(buttons()).toBe(0);
  } finally {
    words.remove();
  }
});

test("another area begins with its current page, however far down the last one was", async () => {
  const { rerender } = await render(<Product area="Fleet" current="Fleet 55" />);
  const sidebar = () => document.querySelector("[data-livery='app-shell.sidebar']");
  await expect.poll(() => sidebar()?.scrollTop).toBeGreaterThan(0);
  await rerender(<Product area="Access" current="Access 0" />);
  expect(sidebar()?.scrollTop).toBe(0);
});

test("which entries have no room", () => {
  // Five entries of 90 pixels, 10 apart. The third one begins a group, and stands 30 further away.
  const places = [0, 100, 230, 330, 430].map((start) => ({ start, end: start + 90 }));
  const button = 32;
  expect(withoutRoom(places, { room: 520, button, current: 0 })).toEqual([]);
  expect(withoutRoom(places, { room: 519, button, current: 0 })).toEqual([4]);
  // The button has its room as well: 420 for four entries, 40 for the distance, 32 for itself.
  expect(withoutRoom(places, { room: 491, button, current: 0 })).toEqual([3, 4]);
  // The last one is the current one, and another one makes room for it.
  expect(withoutRoom(places, { room: 491, button, current: 4 })).toEqual([2, 3]);
  expect(withoutRoom(places, { room: 10, button, current: 4 })).toEqual([0, 1, 2, 3]);
  expect(withoutRoom([], { room: 10, button, current: -1 })).toEqual([]);
});
