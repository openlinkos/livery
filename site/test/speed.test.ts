import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openSite, running, type Site, type Width } from "../scripts/browser.ts";
import { ids } from "../src/sources/styles.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

declare global {
  interface Window {
    slow: { tasks: number[]; presses: number[]; shift: number; change?: number | undefined };
  }
}

/**
 * How much this machine has to be slowed for four thousand paragraphs to take 25 ms. That is a laptop of these years
 * at a quarter of its speed, wherever the test runs.
 */
async function slower(page: Page) {
  const free = await page.evaluate(() => {
    const times = Array.from({ length: 8 }, () => {
      const from = performance.now();
      const place = document.createElement("div");
      for (let index = 0; index < 4000; index++) {
        const one = document.createElement("p");
        one.textContent = String(index * 7919);
        place.append(one);
      }
      document.body.append(place);
      place.getBoundingClientRect();
      place.remove();
      return performance.now() - from;
    });
    return Math.min(...times);
  });
  return Math.max(1, 25 / free);
}

/** A visitor with a slow machine, whose browser notes what a person feels. */
async function slowly(width: Width) {
  const context = await site.visit(width, "light", { reducedMotion: "no-preference" });
  await context.addInitScript(() => {
    window.slow = { tasks: [], presses: [], shift: 0 };
    const note = (type: string, take: (one: PerformanceEntry) => void, more = {}) =>
      new PerformanceObserver((list) => list.getEntries().forEach(take)).observe({
        type,
        buffered: true,
        ...more,
      });
    note("longtask", (one) => window.slow.tasks.push(one.duration));
    note("event", (one) => window.slow.presses.push(one.duration), { durationThreshold: 16 });
    note("layout-shift", (one) => {
      const { value, hadRecentInput } = one as PerformanceEntry & {
        value: number;
        hadRecentInput: boolean;
      };
      if (!hadRecentInput) window.slow.shift += value;
    });
  });
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: await slower(page) });
  return { context, page };
}
const worst = (page: Page) =>
  page.evaluate(() => ({
    task: Math.max(0, ...window.slow.tasks),
    press: Math.max(0, ...window.slow.presses),
    shift: window.slow.shift,
  }));

/**
 * In milliseconds. A task of 200 is felt as a halt, and an answer after 200 as a delay. A change of style draws a whole
 * other application, which takes up to 250 on the machine of the workflow.
 */
const budget = { task: 200, press: 200, change: 300 };

/**
 * From a press on an act to the picture in which its style is drawn, as the page itself sees it. The time around
 * Playwright's click is another one: it waits until the button stands still, and on a slow machine that takes longer
 * than the change.
 */
async function changeTo(page: Page, index: number) {
  const act = page.locator(".site-player-acts button").nth(index);
  await act.evaluate((button, style) => {
    window.slow.change = undefined;
    const pressed = (event: Event) => {
      const look = () => {
        const app = document.querySelector<HTMLIFrameElement>(".site-app[data-shown]");
        if (app?.contentWindow?.location.pathname.startsWith(`/view/${style}/`))
          // After the work of this picture.
          setTimeout(() => {
            window.slow.change = performance.now() - event.timeStamp;
          });
        else requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    };
    button.addEventListener("click", pressed, { capture: true, once: true });
  }, ids[index]);
  await act.click();
  const took = await page.waitForFunction(() => window.slow.change);
  return (await took.jsonValue()) as number;
}

// Other tests run on this machine at the same time. What holds in one of three runs is what the page does by itself.
describe.each([1440, 390] as Width[])("at %i, on a slow machine", { retry: 2 }, (width) => {
  it("the demonstration halts nowhere and shifts nothing", { timeout: 90_000 }, async () => {
    const { context, page } = await slowly(width);
    await page.goto("/");
    await page.locator(".site-stage").scrollIntoViewIfNeeded();
    // The whole of it, and the beginning of the second time.
    await page.waitForTimeout(26_000);
    const { task, shift } = await worst(page);
    expect(task).toBeLessThan(budget.task);
    expect(shift).toBe(0);
    await context.close();
  });

  it("another style, another screen and another width are there at once", {
    timeout: 90_000,
  }, async () => {
    const { context, page } = await slowly(width);
    await page.goto("/");
    await page.locator(".site-stage").scrollIntoViewIfNeeded();
    await page.waitForTimeout(9000);
    await running(page);
    const box = await page.locator(".site-stage").boundingBox();
    await page.mouse.click((box?.x ?? 0) + 200, (box?.y ?? 0) + 330);
    for (let index = ids.length - 1; index >= 0; index--) {
      expect(await changeTo(page, index)).toBeLessThan(budget.change);
      await page.waitForTimeout(1300);
    }
    await page.goto(`/styles/${ids[0]}`);
    await page.locator(".site-stage").scrollIntoViewIfNeeded();
    await running(page);
    for (const group of await page.getByRole("radiogroup").all())
      for (const one of (await group.getByRole("radio").all()).slice(0, 4)) {
        await one.click();
        await page.waitForTimeout(400);
      }
    const { task, press, shift } = await worst(page);
    expect(press).toBeLessThan(budget.press);
    expect(task).toBeLessThan(budget.task);
    expect(shift).toBe(0);
    await context.close();
  });
});
