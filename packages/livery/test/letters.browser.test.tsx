import "@openlinkos/livery/base.css";
import { Terminal } from "@openlinkos/livery";
import { afterEach, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";

const one = { columns: 100, rows: 12, events: [[0, "web-01 $ "]] as const };
const two = {
  ...one,
  columns: 72,
  events: [...one.events, [1, { columns: 100, rows: 16 }]] as const,
};
const lines = () => document.querySelector<HTMLElement>(".xterm-screen");
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

// xterm.js rounds the width of a letter down to whole pixels. Letters that are chosen by it could
// become larger and smaller in turn, and whoever does that in every frame never sees them drawn.
test.each([
  ["one size", one],
  ["two sizes", two],
])(
  "the letters of a recording with %s stay as large as they are",
  async (_, recording) => {
    const restless: string[] = [];
    for (const width of [420, 505, 590, 641, 675, 692, 709, 743, 794, 878]) {
      const { unmount } = await render(
        <div style={{ inlineSize: width }}>
          <Terminal label="Session" recording={recording} defaultPosition={2} />
        </div>,
      );
      await expect.poll(() => lines()?.offsetWidth, { timeout: 10_000 }).toBeGreaterThan(0);
      for (let wait = 0; wait < 12; wait++) await frame();
      const seen = new Set<string>();
      for (let look = 0; look < 8; look++) {
        await frame();
        seen.add(`${lines()?.offsetWidth} x ${lines()?.offsetHeight}`);
      }
      if (seen.size > 1) restless.push(`${width}: ${[...seen].join(", ")}`);
      const room =
        (document.querySelector('[data-livery="terminal.screen"]')?.clientWidth ?? 0) - 14;
      const isSmallest = document.querySelector<HTMLElement>(".xterm")?.style.fontSize === "10px";
      if (!isSmallest) expect(lines()?.offsetWidth, `lines at ${width}`).toBeLessThanOrEqual(room);
      await unmount();
    }
    expect(restless).toEqual([]);
  },
  60_000,
);

// xterm.js draws letters ahead, on a canvas of its own. Outside of the page the letters get another
// smoothing than the page asks for, and on a Mac they are bolder than those beside them.
test("letters are drawn ahead on a canvas that stands in the page", async () => {
  const drawn = new Map<HTMLCanvasElement, boolean[]>();
  const { fillText } = CanvasRenderingContext2D.prototype;
  vi.spyOn(CanvasRenderingContext2D.prototype, "fillText").mockImplementation(function (
    this: CanvasRenderingContext2D,
    ...given
  ) {
    drawn.set(this.canvas, [...(drawn.get(this.canvas) ?? []), this.canvas.isConnected]);
    fillText.apply(this, given);
  });
  // That is done in idle time, of which a browser that runs many tests has hardly any.
  vi.spyOn(window, "requestIdleCallback").mockImplementation((work) =>
    window.setTimeout(() => work({ didTimeout: false, timeRemaining: () => 50 })),
  );
  // Nobody sees it yet, so everything is drawn ahead.
  await render(
    <div style={{ inlineSize: 640, marginBlockStart: "300vh" }}>
      <Terminal label="Session" recording={two} defaultPosition={2} />
    </div>,
  );
  // Some canvases were for another size of the letters, and are not used any more.
  const used = () =>
    [...document.querySelectorAll("canvas")].flatMap((one) => drawn.get(one) ?? []);
  await expect.poll(() => used().length, { timeout: 10_000 }).toBeGreaterThan(90);
  expect(used().every((isInPage) => isInPage)).toBe(true);
});
