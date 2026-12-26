// What a server has written and the browser takes over.
import "@openlinkos/livery/base.css";
import { AppShell, BarChart, LiveryProvider, NavList, Time, Timeline } from "@openlinkos/livery";
import type { ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

const at = "2026-03-01T10:00:00Z";

/** Writes the HTML as a server does, and gives it to `look` before React has it and after that. */
async function takeOver(
  children: ReactNode,
  look: (root: HTMLElement) => unknown,
  change = (html: string) => html,
) {
  const application = (
    <LiveryProvider locale="en" timeZone="UTC" now={at}>
      {children}
    </LiveryProvider>
  );
  const root = document.body.appendChild(document.createElement("div"));
  root.innerHTML = change(renderToString(application));
  const before = look(root);
  const reports: string[] = [];
  const taken = hydrateRoot(root, application, {
    onRecoverableError: (error) => reports.push(String(error)),
  });
  await new Promise((resolve) => setTimeout(resolve, 200));
  const after = look(root);
  taken.unmount();
  root.remove();
  return { before, after, reports };
}

// The two know dates from different editions of the same book: `Mar 1, 2026, 10:00 AM` in one is
// `Mar 1, 2026 at 10:00 AM` in the other.
test.each([
  ["Time", <Time key="" at={at} format="exact" />],
  ["Time, seen from now", <Time key="" at="2026-02-27T09:00:00Z" />],
  [
    "Timeline",
    <Timeline key="" items={[{ id: "1", label: "Restarted", at: "2026-02-20T10:00:00Z" }]} />,
  ],
  [
    "BarChart",
    <BarChart
      key=""
      label="Runs"
      axis="time"
      series={[{ id: "runs", label: "Runs" }]}
      items={[{ id: "1", start: at, values: { runs: 2 } }]}
    />,
  ],
])("%s keeps the words of the server for a moment", async (_, element) => {
  const words = (root: HTMLElement) => /\S+ \S+ or so/.exec(root.textContent)?.[0];
  const { before, after, reports } = await takeOver(element, words, (html) =>
    html.replace(/(>[^<]*(?:Mar \d|(?:Feb|February) \d+|days))/g, "$1 or so"),
  );
  expect(before).toBeDefined();
  expect(after).toBe(before);
  expect(reports).toEqual([]);
});

test("a page in a narrow window does not move when it comes alive", async () => {
  await page.viewport(390, 800);
  const { before, after, reports } = await takeOver(
    <AppShell brand="Console" sidebar={<NavList label="Console" items={[]} />}>
      <p>Machines</p>
    </AppShell>,
    (root) => {
      const { x, y, width } = root.querySelector("p")?.getBoundingClientRect() ?? {};
      return { x, y, width };
    },
  );
  expect(after).toEqual(before);
  expect(reports).toEqual([]);
  await page.viewport(1280, 800);
});
