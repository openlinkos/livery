import "@openlinkos/livery/base.css";
import { AppShell, LiveryProvider, NavList } from "@openlinkos/livery";
import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";

// As if the connection had gone when the button for the others was wanted.
const asked = vi.hoisted(() => ({ count: 0 }));
vi.mock("../dist/components/nav-list/More.js", () => {
  asked.count += 1;
  throw new Error("offline");
});

test("the keyboard leads to every area when the button for the others cannot be fetched", async () => {
  await page.viewport(1280, 800);
  const items = Array.from({ length: 60 }, (_, index) => ({
    id: String(index),
    label: `Area ${index + 1}`,
    href: `#area-${index + 1}`,
  }));
  await render(
    <LiveryProvider>
      <AppShell brand="Beacon" areas={<NavList label="Areas" items={items} current="0" />}>
        Overview
      </AppShell>
    </LiveryProvider>,
  );
  const shown = () =>
    [...document.querySelectorAll("[data-livery='app-shell.areas'] a")].filter((entry) =>
      entry.checkVisibility(),
    );
  await expect.poll(() => asked.count, { timeout: 10_000 }).toBe(1);
  await expect.poll(() => shown().length).toBe(items.length);
});
