import "@openlinkos/livery/base.css";
import { LiveryProvider, Terminal, type TerminalSize } from "@openlinkos/livery";
import { expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";

const frames = async (count: number) => {
  for (let frame = 0; frame < count; frame++) await new Promise(requestAnimationFrame);
};

/** A terminal somewhere on the page, and what it says of its size. */
async function shell(above: string, density: "comfortable" | "compact" = "comfortable") {
  let size = (): TerminalSize => ({ columns: 0, rows: 0 });
  const { container } = await render(
    <LiveryProvider density={density}>
      <div style={{ blockSize: above }} />
      <Terminal
        label="Shell on web-01"
        output={(_, ask) => {
          size = ask;
        }}
        readOnly
      />
    </LiveryProvider>,
  );
  await vi.waitFor(() => expect(size().columns).toBeGreaterThan(0));
  return { container, size: () => size() };
}

test("keeps its size out of view while the browser has no time to draw it", async () => {
  // xterm.js waits for an idle moment there. On a slow machine it comes late.
  const idle = vi.spyOn(window, "requestIdleCallback").mockReturnValue(1);
  const { container, size } = await shell("300vh");
  await frames(10);
  const before = size();
  const room = container.querySelector<HTMLElement>('[data-livery="terminal.screen"]');
  if (room) room.style.inlineSize = `${room.clientWidth - 60}px`;
  await frames(20);
  const { columns, rows } = size();
  expect(rows).toBe(before.rows);
  expect(columns).toBeLessThan(before.columns);
  expect(columns).toBeGreaterThan(before.columns - 15);
  idle.mockRestore();
});

test("asks for no size when it has been taken off the page", async () => {
  const failed = vi.fn();
  window.addEventListener("error", failed);
  const { container } = await shell("0");
  container.remove();
  await frames(5);
  window.removeEventListener("error", failed);
  expect(failed).not.toHaveBeenCalled();
});

test.each(["comfortable", "compact"] as const)("fills its place, %s", async (density) => {
  const { container, size } = await shell("0", density);
  await frames(10);
  const screen = container.querySelector<HTMLElement>('[data-livery="terminal.screen"]');
  const drawn = container.querySelector(".xterm-screen")?.getBoundingClientRect();
  if (!screen || !drawn) throw new Error("There is no terminal.");
  const { paddingInlineStart, paddingInlineEnd, paddingBlockStart, paddingBlockEnd } =
    getComputedStyle(screen);
  const around = (...lengths: string[]) =>
    lengths.reduce((sum, length) => sum + Number.parseFloat(length), 0);
  const { columns, rows } = size();
  // What is left is less than one more letter, beside the 14 pixels of the scroll bar.
  const width = screen.clientWidth - around(paddingInlineStart, paddingInlineEnd) - 14;
  const height = screen.clientHeight - around(paddingBlockStart, paddingBlockEnd);
  expect(drawn.width).toBeLessThanOrEqual(width + 0.5);
  expect(drawn.width + drawn.width / columns).toBeGreaterThan(width - 0.5);
  expect(drawn.height).toBeLessThanOrEqual(height + 0.5);
  expect(drawn.height + drawn.height / rows).toBeGreaterThan(height - 0.5);
});
