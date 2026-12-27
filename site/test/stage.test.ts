import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  type Mode,
  openSite,
  running,
  type Site,
  staged,
  toEnd,
  type Width,
} from "../scripts/browser.ts";
import { siteOf } from "../src/site.ts";
import { ids } from "../src/sources/styles.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

const first = `/styles/${ids[0]}`;

/** Every page on which the example application or a component runs. */
const addresses = [...siteOf().pages]
  .filter(
    ([, page]) => "demo" in page || ("screens" in page && page.type === "style") || "shown" in page,
  )
  .map(([address]) => address);

declare global {
  interface Window {
    places: Set<string>;
  }
}

/** Writes down at every frame how high the page is, where the stage stands and how far one has scrolled. */
const watch = (page: Page) =>
  page.evaluate(() => {
    window.places = new Set();
    const note = () => {
      const box = document.querySelector(".site-stage")?.getBoundingClientRect();
      const controls = document
        .querySelector(".site-showcase-controls, .site-player")
        ?.getBoundingClientRect();
      window.places.add(
        [
          document.documentElement.scrollHeight,
          document.documentElement.scrollWidth,
          window.scrollY,
          box?.x,
          box?.y,
          box?.width,
          box?.height,
          controls?.y,
          controls?.height,
        ].join(" "),
      );
      requestAnimationFrame(note);
    };
    note();
  });

/** Scrolls as a person does who is going to press the controls: they and the stage are in sight. */
const toControls = (page: Page) =>
  page.evaluate(() => {
    const first = document.querySelector(".site-screens, .site-showcase-controls, .site-stage");
    const top = first?.getBoundingClientRect().top ?? 0;
    window.scrollBy({ top: top - 72, behavior: "instant" });
  });

/** Chooses everything that can be chosen about the stage, one after the other, and waits for each. */
async function chooseAll(page: Page) {
  const groups = page.locator(":is(.site-showcase, .site-demo) [role=radiogroup]");
  for (let group = 0; group < (await groups.count()); group++) {
    const options = groups.nth(group).getByRole("radio");
    for (let index = (await options.count()) - 1; index >= 0; index--) {
      // Not with the click of Playwright, which scrolls to what it presses.
      await options.nth(index).evaluate((one: HTMLElement) => one.click());
      await page.waitForTimeout(60);
      await running(page);
    }
  }
}

describe("the stage", () => {
  it("stands on the first page, on the page of every style and on that of every part", () => {
    expect(addresses.length).toBeGreaterThan(100);
  });

  it.each([1440, 390] as Width[])(
    "at %i keeps its size and its place, and the page its height, whatever is chosen about it",
    { timeout: 600_000 },
    async (width) => {
      const moved: string[] = [];
      const waiting = [...addresses];
      const work = async (mode: Mode) => {
        const context = await site.visit(width, mode, { reducedMotion: "no-preference" });
        const page = await context.newPage();
        for (let address = waiting.shift(); address; address = waiting.shift()) {
          await page.goto(address);
          // The application is used on the first page, and does not play while its place is measured.
          if (await page.locator(".site-demo").count()) await toEnd(page);
          await staged(page);
          await toControls(page);
          await page.waitForTimeout(400);
          await watch(page);
          await chooseAll(page);
          const places = await page.evaluate(() => [...window.places]);
          if (places.length !== 1) moved.push(`${address}: ${places.slice(0, 4).join(" | ")}`);
        }
        await context.close();
      };
      await Promise.all((["light", "dark", "light", "dark"] as Mode[]).map(work));
      expect(moved).toEqual([]);
    },
  );

  it("has the same size before the application is there, and without scripts", async () => {
    for (const width of [1440, 390] as Width[]) {
      const context = await site.visit(width, "light");
      const page = await context.newPage();
      await page.route("**/view/**", (route) => route.abort());
      const plain = await site.visit(width, "light", { javaScriptEnabled: false });
      const still = await plain.newPage();
      for (const address of ["/", first]) {
        await page.goto(address, { waitUntil: "load" });
        await still.goto(address);
        // Once the page has come in.
        await page.waitForTimeout(200);
        const box = await page.locator(".site-stage").boundingBox();
        expect(await still.locator(".site-stage").boundingBox(), address).toEqual(box);
      }
      await context.close();
      await plain.close();
    }
  });

  it("has the chosen screen in the address, and goes there again", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    await page.goto(first);
    await staged(page);
    await page.locator(".site-screens").getByRole("radio").nth(2).click();
    await page.waitForFunction(() => window.location.search.includes("screen="));
    const at = () =>
      page.evaluate(() => {
        const frame = document.querySelector<HTMLIFrameElement>(".site-app[data-shown]");
        return frame?.contentWindow?.location.pathname;
      });
    await expect.poll(at).not.toBe(`/view/${ids[0]}/`);
    const shown = await at();
    expect(shown).toMatch(/^\/view\/[a-z]+\/./);
    await page.reload();
    await staged(page);
    await expect.poll(at).toBe(shown);
    await context.close();
  });

  it("follows where a person goes inside the application", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    await page.goto(first);
    await staged(page);
    const before = await page.getByRole("radio", { checked: true }).first().textContent();
    await page.frameLocator(".site-app").getByRole("link", { name: "Settings" }).first().click();
    await page.waitForFunction(() => window.location.search.includes("screen="));
    expect(await page.getByRole("radio", { checked: true }).first().textContent()).not.toBe(before);
    await context.close();
  });
});
