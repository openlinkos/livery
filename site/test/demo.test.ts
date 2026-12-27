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

  it("begins with a finished interface and never with an empty window", async () => {
    const plain = await site.visit(1440, "light", { javaScriptEnabled: false });
    const still = await plain.newPage();
    await still.goto("/");
    const written = await still.locator(".site-talk").innerText();
    expect(written).toContain(acts[0]?.says);
    expect(
      await still
        .locator(".site-stage img")
        .evaluate((one: HTMLImageElement) => one.complete && one.naturalWidth),
    ).toBe(1280);
    await plain.close();

    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    // The application takes longer than the page to come.
    await page.route("**/view/**", async (route) => {
      await new Promise((done) => setTimeout(done, 1500));
      await route.continue();
    });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    expect(await page.locator(".site-talk").innerText()).toBe(written);
    for (let time = 0; time < 40; time++) {
      const seen = await page.evaluate(() => ({
        empty: document.querySelector(".site-demo")?.hasAttribute("data-empty"),
        shown: document.querySelectorAll(".site-app[data-shown], .site-stage-still img").length,
      }));
      expect(seen.empty).toBe(false);
      expect(seen.shown).toBeGreaterThan(0);
      if ((await now(page)).style === acts[1]?.style) break;
      await page.waitForTimeout(200);
    }
    expect((await now(page)).style).toBe(acts[1]?.style);
    await context.close();
  });

  it("shows its pictures, and does not play, when the application does not come", {
    timeout: 60_000,
  }, async () => {
    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    await page.route("**/view/**", (route) => route.abort());
    await page.goto("/");
    await page.waitForFunction(() => !document.querySelector(".site-demo[data-playing]"), null, {
      timeout: 30_000,
    });
    expect(await page.locator(".site-demo").getAttribute("data-empty")).toBeNull();
    expect(await page.locator(".site-stage-still img").isVisible()).toBe(true);
    await context.close();
  });

  it("is seen on the first screen of a phone, with what Livery is and the keys", async () => {
    for (const address of ["/", "/zh"]) {
      const context = await site.visit(390, "light");
      const page = await context.newPage();
      await page.goto(address);
      await running(page);
      const [title, keys, stage] = await Promise.all(
        ["h1", ".site-player-keys", ".site-stage"].map((one) => page.locator(one).boundingBox()),
      );
      const under = (box: typeof title) => (box ? box.y + box.height : Number.NaN);
      expect(under(title ?? null)).toBeLessThan(200);
      // With the bars of a browser on it a phone shows about 660 pixels, and without them 844.
      expect(under(keys ?? null)).toBeLessThan(480);
      expect(660 - (stage?.y ?? Number.NaN)).toBeGreaterThan(220);
      expect(under(stage ?? null)).toBeLessThan(844);
      await context.close();
    }
  });

  it("can be stopped, stepped and sent to an act", async () => {
    const context = await site.visit(1440, "light", moving);
    const page = await context.newPage();
    await page.goto("/");
    const [back, play, on] = [0, 1, 2].map((one) =>
      page.locator(".site-player-keys button").nth(one),
    );
    await toEnd(page);
    const first = { act: 0, playing: false, done: 4, style: acts[0]?.style };
    expect(await now(page)).toMatchObject(first);
    await play?.click();
    await page.waitForFunction(() =>
      document.querySelector(".site-demo")?.matches("[data-act='1']"),
    );
    await play?.click();
    const stopped = await page.locator(".site-talk-says").innerHTML();
    await page.waitForTimeout(500);
    expect(await page.locator(".site-talk-says").innerHTML()).toBe(stopped);
    await on?.click();
    await on?.click();
    await expect.poll(async () => (await now(page)).style).toBe(acts[1]?.style);
    await running(page);
    expect(await now(page)).toMatchObject({ act: 1, done: 4, style: acts[1]?.style });
    await back?.click();
    expect(await now(page)).toMatchObject({ act: 1, done: 0 });
    await back?.click();
    await running(page);
    expect(await now(page)).toMatchObject(first);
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
