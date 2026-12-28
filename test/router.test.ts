import { type Browser, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundle, ids, at as open } from "./project/bundle.ts";

/**
 * The router belongs to the project. A style gets it with `connect`, and every link, menu and row of the style then
 * goes through it. Routers differ in when they draw the next page and in whether they move it themselves.
 */

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch();
});
afterAll(() => browser.close());

describe.each(ids)("the router of a project with %s", { timeout: 6_000 }, (id) => {
  let html = "";
  beforeAll(async () => {
    html = await bundle(id, "router.tsx");
  });
  const at = (address: string, work: (page: Page) => Promise<void>) =>
    open(browser, { html, address }, work);
  const story = (page: Page) =>
    page.evaluate(() => (window as unknown as { story: string[] }).story);
  const press = (page: Page, name: string) => page.getByRole("link", { name, exact: true }).click();
  const isAt = (page: Page, title: string) =>
    page.getByRole("heading", { name: title, exact: true }).waitFor();

  it("moves when the router draws at once", () =>
    at("/", async (page) => {
      await press(page, "Orders");
      await isAt(page, "Orders");
      await expect
        .poll(() => story(page))
        .toEqual([
          "movement begins",
          "go /orders",
          "drawn /orders",
          "movement shows Orders",
          "movement",
        ]);
    }));

  it.each(["later", "after it is done"])(
    "waits for a router that draws %s, and shows the new page and not the old one",
    (when) =>
      at(`/?draws=${when}`, async (page) => {
        await press(page, "Orders");
        await isAt(page, "Orders");
        await expect
          .poll(() => story(page))
          .toEqual([
            "movement begins",
            "go /orders",
            "drawn /orders",
            "movement shows Orders",
            "movement",
          ]);
      }),
  );

  it("does not hold the page still for a router that takes long", () =>
    at("/?draws=slowly", async (page) => {
      await press(page, "Orders");
      await expect.poll(() => story(page), { timeout: 700 }).toContain("no movement");
      expect(await story(page)).not.toContain("drawn /orders");
      await isAt(page, "Orders");
    }));

  it("leaves the movement to a router that moves by itself", () =>
    at("/?draws=by itself", async (page) => {
      await press(page, "Orders");
      await isAt(page, "Orders");
      expect(await story(page)).toEqual(["go /orders", "drawn /orders"]);
    }));

  it("does not move when the router stays where it is", () =>
    at("/?refuses", async (page) => {
      await press(page, "Orders");
      await expect.poll(() => story(page)).toContain("no movement");
      await isAt(page, "Start");
    }));

  it("leaves an address outside and a new tab to the browser", () =>
    at("/", async (page) => {
      const outside = page.getByRole("link", { name: "Elsewhere" });
      expect(await outside.getAttribute("href")).toBe("https://elsewhere.example/orders");
      const [tab] = await Promise.all([
        page.waitForEvent("popup"),
        press(page, "Orders in a new tab"),
      ]);
      await tab.close();
      expect(await story(page)).toEqual([]);
      await outside.click();
      await page.waitForURL("https://elsewhere.example/orders");
    }));
});
