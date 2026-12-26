import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Mode, openSite, running, type Site, staged, type Width } from "../scripts/browser.ts";
import { siteOf } from "../src/site.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

/** Every page on which the example application or a component runs. */
const addresses = [...siteOf().pages]
  .filter(([, page]) => "stage" in page || "screens" in page || "shown" in page)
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
      const box = document.querySelector(".ledger-stage")?.getBoundingClientRect();
      const controls = document.querySelector(".ledger-stage-controls")?.getBoundingClientRect();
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
    const top = document.querySelector(".ledger-stage-controls")?.getBoundingClientRect().top ?? 0;
    window.scrollBy({ top: top - 72, behavior: "instant" });
  });

/** Chooses everything that can be chosen above the stage, one after the other, and waits for each. */
async function chooseAll(page: Page) {
  const groups = page.locator(".ledger-stage-controls [role=radiogroup]");
  for (let group = 0; group < (await groups.count()); group++) {
    const options = groups.nth(group).getByRole("radio");
    const count = await options.count();
    for (let index = count - 1; index >= 0; index--) {
      await options.nth(index).click();
      await page.waitForTimeout(60);
      await running(page);
    }
  }
}

/** What stands above the stage and reaches into it. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const top = document.querySelector(".ledger-stage")?.getBoundingClientRect().top ?? 0;
    return [...document.querySelectorAll(".ledger-stage-controls > *")]
      .filter((one) => one.getBoundingClientRect().bottom > top)
      .map((one) => one.textContent);
  });

describe("the stage", () => {
  it("stands on the first page, on the page of every style and on that of every part", () => {
    expect(addresses.length).toBeGreaterThan(100);
  });

  it.each([1440, 390] as Width[])(
    "at %i keeps its size and its place, and the page its height, whatever is chosen above it",
    { timeout: 600_000 },
    async (width) => {
      const moved: string[] = [];
      const waiting = [...addresses];
      const work = async (mode: Mode) => {
        const context = await site.visit(width, mode, { reducedMotion: "no-preference" });
        const page = await context.newPage();
        for (let address = waiting.shift(); address; address = waiting.shift()) {
          await page.goto(address);
          await staged(page);
          await toControls(page);
          await watch(page);
          const under = await covered(page);
          if (under.length > 0) moved.push(`${address}: the stage covers ${under}`);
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

  it.each([1440, 390] as Width[])(
    "at %i has the same size for every screen of the example",
    { timeout: 120_000 },
    async (width) => {
      const context = await site.visit(width, "light");
      const page = await context.newPage();
      await page.goto("/");
      await staged(page);
      await toControls(page);
      await watch(page);
      // With the keyboard, because a click of Playwright scrolls to what it presses.
      const choice = page.locator(".ledger-stage-controls").getByRole("combobox");
      await choice.evaluate((one: HTMLElement) => one.focus({ preventScroll: true }));
      const seen = new Set([await choice.textContent()]);
      for (;;) {
        await page.keyboard.press("Enter");
        const chosen = page.locator("[role=option][aria-selected=true]:focus");
        await chosen.waitFor();
        if (await chosen.evaluate((one) => one.nextElementSibling === null)) break;
        await page.keyboard.press("ArrowDown");
        await page.locator("[role=option][aria-selected=false]:focus").waitFor();
        await page.keyboard.press("Enter");
        await page.getByRole("listbox").waitFor({ state: "hidden" });
        await running(page);
        seen.add(await choice.textContent());
      }
      expect(seen.size).toBeGreaterThan(10);
      expect(await page.evaluate(() => [...window.places])).toHaveLength(1);
      await context.close();
    },
  );

  it("has the same size before the application is there", async () => {
    for (const width of [1440, 390] as Width[]) {
      const context = await site.visit(width, "light");
      const page = await context.newPage();
      await page.route("**/view/**", (route) => route.abort());
      await page.goto("/", { waitUntil: "commit" });
      const box = () =>
        page.evaluate(() => {
          const { x, y, width, height } =
            document.querySelector(".ledger-stage")?.getBoundingClientRect() ?? new DOMRect();
          return [x, y + window.scrollY, width, height, document.documentElement.scrollHeight];
        });
      await page.waitForLoadState("load");
      const before = await box();
      const context2 = await site.visit(width, "light", { javaScriptEnabled: false });
      const still = await context2.newPage();
      await still.goto("/");
      const stage = await still.locator(".ledger-stage").boundingBox();
      expect([stage?.x, stage?.y, stage?.width, stage?.height]).toEqual(before.slice(0, 4));
      await context.close();
      await context2.close();
    }
  });

  it("keeps the screen and the scrolling when the style changes, and has the choice in the address", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    await page.goto("/");
    await staged(page);
    await page.locator(".ledger-stage-controls").getByRole("combobox").click();
    await page.getByRole("option").nth(1).click();
    await page.waitForTimeout(60);
    await staged(page);
    const chosen = new URL(page.url()).search;
    expect(chosen).toContain("screen=");
    const shown = await page.locator(".ledger-stage-page").getAttribute("src");
    await page.reload();
    await staged(page);
    expect(await page.locator(".ledger-stage-page").getAttribute("src")).toBe(shown);
    const styles = page.locator(".ledger-stage-controls [role=radiogroup]");
    if ((await styles.count()) > 2) {
      await styles.first().getByRole("radio").nth(1).click();
      await page.waitForTimeout(60);
      await staged(page);
      const next = await page.locator(".ledger-stage-page").getAttribute("src");
      expect(next?.split("/").slice(3)).toEqual(shown?.split("/").slice(3));
      expect(next).not.toBe(shown);
    }
    await context.close();
  });
});
