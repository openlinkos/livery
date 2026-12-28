import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kindsOf, openSite, running, type Site, type Width } from "../scripts/browser.ts";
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

/** A visitor whose browser notes what a person feels. */
async function visitor(width: Width) {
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
  return context;
}
const shiftOf = (page: Page) => page.evaluate(() => window.slow.shift);

/**
 * A visitor with a slow machine: four thousand paragraphs take 25 ms on it, wherever the test runs. That is a laptop of
 * these years at a quarter of its speed. The machine of a workflow has fast and slow moments, so `again` measures it
 * anew, and is called before everything whose time counts.
 */
async function slowly(width: Width) {
  const context = await visitor(width);
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  // It is measured in a page of its own, which has no styles and is not slowed.
  const beside = await context.newPage();
  await page.bringToFront();
  const again = async () => {
    const free = await beside.evaluate(() => {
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
    await session.send("Emulation.setCPUThrottlingRate", { rate: Math.max(1, 25 / free) });
  };
  await again();
  return { context, page, again };
}

/**
 * In milliseconds. A task of 200 is felt as a halt, and an answer after 200 as a delay. A change of style draws a whole
 * other application.
 */
const budget = { task: 200, press: 200, change: 300 };

/**
 * Something else on the machine makes one measure too long, and never too short. So everything is done three times, and
 * the one in the middle counts. What the page itself does slowly is slow each time.
 */
const times = [1, 2, 3];
const middle = (all: number[]) => [...all].sort((one, other) => one - other)[1] ?? 0;
/** The measures are in the log also when they are good, to see how near they are. */
const say = (what: string, all: number[]) => console.log(`${what}: ${all.join(", ")} ms`);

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

describe.each([1440, 390] as Width[])("at %i", (width) => {
  /** With a font that comes late a page is drawn in another one before, and a word has another width in it. */
  it("nothing on a page moves as it loads, also when the fonts are late", {
    timeout: 120_000,
  }, async () => {
    const context = await visitor(width);
    await context.route("**/*.woff2", async (route) => {
      await new Promise((done) => setTimeout(done, 2000));
      await route.continue().catch(() => undefined);
    });
    const moved = await Promise.all(
      kindsOf().map(async (address) => {
        const page = await context.newPage();
        await page.goto(address);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(300);
        return { address, by: await shiftOf(page) };
      }),
    );
    expect(moved.filter(({ by }) => by > 0)).toEqual([]);
    await context.close();
  });
});

describe.each([1440, 390] as Width[])("at %i, on a slow machine", (width) => {
  it("the demonstration halts nowhere and shifts nothing", { timeout: 150_000 }, async () => {
    const longest: number[] = [];
    // Its halt would come every time. One time without any is enough.
    for (const _ of times) {
      const { context, page } = await slowly(width);
      await page.goto("/");
      await page.locator(".site-stage").scrollIntoViewIfNeeded();
      // The whole of it, and the beginning of the second time.
      await page.waitForTimeout(26_000);
      expect(await shiftOf(page)).toBe(0);
      longest.push(await page.evaluate(() => Math.max(0, ...window.slow.tasks)));
      await context.close();
      if (Math.min(...longest) < budget.task) break;
    }
    say(`the longest task of the demonstration at ${width}`, longest);
    expect(Math.min(...longest)).toBeLessThan(budget.task);
  });

  it("another style is there at once", { timeout: 90_000 }, async () => {
    const { context, page, again } = await slowly(width);
    await page.goto("/");
    await page.locator(".site-stage").scrollIntoViewIfNeeded();
    await page.waitForTimeout(9000);
    await running(page);
    const box = await page.locator(".site-stage").boundingBox();
    await page.mouse.click((box?.x ?? 0) + 200, (box?.y ?? 0) + 330);
    const took = ids.map((): number[] => []);
    for (const _ of times)
      for (let index = ids.length - 1; index >= 0; index--) {
        await again();
        took[index]?.push(Math.round(await changeTo(page, index)));
        await page.waitForTimeout(1300);
      }
    for (const [index, all] of took.entries()) {
      say(`${ids[index]} at ${width}`, all);
      expect(middle(all), ids[index]).toBeLessThan(budget.change);
    }
    expect(await shiftOf(page)).toBe(0);
    await context.close();
  });

  it("another screen, width and mode are there at once", { timeout: 90_000 }, async () => {
    const { context, page, again } = await slowly(width);
    await page.goto(`/styles/${ids[0]}`);
    await page.locator(".site-stage").scrollIntoViewIfNeeded();
    await running(page);
    const took = new Map<string, { press: number[]; task: number[] }>();
    for (const _ of times)
      for (const group of await page.getByRole("radiogroup").all())
        for (const one of (await group.getByRole("radio").all()).slice(0, 4)) {
          await again();
          await page.evaluate(() => {
            window.slow.presses = [];
            window.slow.tasks = [];
          });
          await one.click();
          await page.waitForTimeout(400);
          const name = await one.innerText();
          const all = took.get(name) ?? { press: [], task: [] };
          const { press, task } = await page.evaluate(() => ({
            press: Math.max(0, ...window.slow.presses),
            task: Math.max(0, ...window.slow.tasks),
          }));
          all.press.push(press);
          all.task.push(task);
          took.set(name, all);
        }
    expect(took.size).toBeGreaterThan(5);
    for (const [name, { press, task }] of took) {
      say(`"${name}" at ${width}, answered after`, press);
      expect(middle(press), name).toBeLessThan(budget.press);
      expect(middle(task), name).toBeLessThan(budget.task);
    }
    expect(await shiftOf(page)).toBe(0);
    await context.close();
  });
});
