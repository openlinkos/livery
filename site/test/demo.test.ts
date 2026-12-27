import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { openSite, running, type Site, toEnd, type Width } from "../scripts/browser.ts";
import { siteOf } from "../src/site.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

const home = siteOf().pages.get("/");
if (home?.type !== "home") throw new Error("The first page is missing");
const { acts } = home.demo;

const moving = { reducedMotion: "no-preference" } as const;
/** What the demonstration says and shows at this moment. */
const now = (page: Page) =>
  page.evaluate(() => {
    const demo = document.querySelector<HTMLElement>(".site-demo");
    const frame = document.querySelector<HTMLIFrameElement>(".site-app[data-shown]");
    const steps = [...document.querySelectorAll<HTMLElement>(".site-talk li")];
    return {
      act: Number(demo?.dataset.act),
      playing: demo?.dataset.playing === "true",
      taken: demo?.dataset.taken === "true",
      done: steps.filter((one) => one.dataset.state === "done").length,
      style: frame?.contentWindow?.location.pathname.split("/")[2],
      address: frame?.contentWindow?.location.pathname.split("/").slice(3).join("/"),
    };
  });

describe("the demonstration", () => {
  it("builds an interface and gives it every other style, by itself and again from the beginning", {
    timeout: 90_000,
  }, async () => {
    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    await page.goto("/");
    const seen: string[] = [];
    // The last act and the first one again.
    for (const act of [...acts, acts[0]]) {
      await page.waitForFunction(
        ([style, says]) => {
          const frame = document.querySelector<HTMLIFrameElement>(".site-app[data-shown]");
          const steps = document.querySelectorAll(".site-talk li[data-state=done]").length;
          const text = document.querySelector(".site-talk-says")?.textContent;
          return (
            frame?.contentWindow?.location.pathname.startsWith(`/view/${style}/`) &&
            text === says &&
            steps === document.querySelectorAll(".site-talk li").length
          );
        },
        [act?.style, act?.says] as const,
        { timeout: 40_000 },
      );
      seen.push(act?.style ?? "");
    }
    expect(seen).toHaveLength(acts.length + 1);
    await context.close();
  });

  it("can be stopped, stepped and sent to an act", async () => {
    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    await page.goto("/");
    const [back, play, on] = [0, 1, 2].map((one) =>
      page.locator(".site-player-keys button").nth(one),
    );
    await play?.click();
    const stopped = await page.locator(".site-talk-says").innerHTML();
    await page.waitForTimeout(500);
    expect(await page.locator(".site-talk-says").innerHTML()).toBe(stopped);
    await on?.click();
    await on?.click();
    await running(page);
    expect(await now(page)).toMatchObject({
      act: 0,
      playing: false,
      done: 4,
      style: acts[0]?.style,
    });
    await on?.click();
    await on?.click();
    await page.waitForFunction(() =>
      document.querySelector(".site-demo")?.matches("[data-act='1']"),
    );
    await running(page);
    expect(await now(page)).toMatchObject({ act: 1, done: 4, style: acts[1]?.style });
    await back?.click();
    expect(await now(page)).toMatchObject({ act: 1, done: 0 });
    await page.locator(".site-player-acts button").first().click();
    expect(await now(page)).toMatchObject({ act: 0, playing: true });
    await context.close();
  });

  it("stops when somebody uses the application, and changes the style of what is being used", async () => {
    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    await page.goto("/");
    await toEnd(page);
    await page.locator(".site-player-keys button").nth(1).click();
    const app = page.frameLocator(".site-app[data-shown]");
    await app.getByRole("link", { name: "Science" }).first().click();
    await page.waitForFunction(() => document.querySelector(".site-demo")?.matches("[data-taken]"));
    // The next page takes the focus when it has come in, as it does for a screen reader.
    await page.waitForTimeout(700);
    const field = app.getByRole("searchbox").first();
    await field.click();
    await page.keyboard.type("ozone");
    await expect.poll(() => field.inputValue()).toBe("ozone");
    const { address } = await now(page);
    expect(address).not.toBe("");
    // Nothing plays on, and the other style is at the same address.
    await page.waitForTimeout(600);
    expect(await now(page)).toMatchObject({ playing: false, taken: true, address });
    await page.locator(".site-player-acts button").nth(1).click();
    await expect.poll(async () => (await now(page)).style).toBe(acts[1]?.style);
    expect(await now(page)).toMatchObject({ address, taken: true });
    await page.locator(".site-player-keys button").nth(1).click();
    expect(await now(page)).toMatchObject({ act: 0, playing: true, taken: false });
    await context.close();
  });

  it.each([1440, 390] as Width[])("at %i costs nothing while nobody sees it", async (width) => {
    const context = await site.visit(width, "light", moving);
    const page = await context.newPage();
    await page.goto("/");
    await page.waitForTimeout(600);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(900);
    const session = await context.newCDPSession(page);
    await session.send("Performance.enable");
    const scripts = async () => {
      const { metrics } = await session.send("Performance.getMetrics");
      return metrics.find((one) => one.name === "ScriptDuration")?.value ?? 0;
    };
    const [says, before] = [await page.locator(".site-talk-says").innerHTML(), await scripts()];
    await page.waitForTimeout(2000);
    expect(await page.locator(".site-talk-says").innerHTML()).toBe(says);
    expect((await scripts()) - before).toBeLessThan(0.005);
    const moves = await page.evaluate(() =>
      [document, ...[...document.querySelectorAll("iframe")].map((one) => one.contentDocument)]
        .flatMap((one) => one?.getAnimations() ?? [])
        .filter((one) => one.playState === "running" && one.timeline instanceof DocumentTimeline)
        .map((one) => (one as CSSAnimation).animationName),
    );
    expect(moves).toEqual([]);
    await context.close();
  });

  it("shows each act as it ends, and moves nothing, to whoever asked for less movement", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    await page.goto("/");
    await running(page);
    expect(await now(page)).toMatchObject({ act: 0, playing: false, done: 4 });
    await page.locator(".site-player-acts button").nth(1).click();
    await page.waitForFunction(() =>
      document.querySelector(".site-demo")?.matches("[data-act='1']"),
    );
    await running(page);
    expect(await now(page)).toMatchObject({ act: 1, playing: false, style: acts[1]?.style });
    await context.close();
  });
});

describe("the wheel over the application", () => {
  it("moves the page until somebody uses the application, and afterwards at the end of its lists", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    for (const address of ["/", ...acts.map((one) => `/styles/${one.style}`)]) {
      await page.goto(address);
      await running(page);
      const stage = page.locator(".site-stage");
      const turn = async (times: number) => {
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        const box = await stage.boundingBox();
        await page.mouse.move((box?.x ?? 0) + 500, Math.min(850, (box?.y ?? 0) + 300));
        for (let time = 0; time < times; time++) {
          await page.mouse.wheel(0, 100);
          await page.waitForTimeout(120);
        }
        await page.waitForTimeout(300);
        return page.evaluate(() => window.scrollY);
      };
      expect(await turn(3), address).toBe(300);
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      const box = await stage.boundingBox();
      await page.mouse.click((box?.x ?? 0) + 330, (box?.y ?? 0) + 40);
      expect(await turn(24), `${address} in use`).toBeGreaterThan(100);
    }
    await context.close();
  });
});
