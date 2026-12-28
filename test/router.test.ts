import { resolve } from "node:path";
import type { Page } from "playwright";
import { type Browser, chromium } from "playwright";
import { build } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * The router belongs to the project. A style gets it with `connect`, and every link, menu and row of the style then
 * goes through it. Routers differ in when they draw the next page and in whether they move it themselves.
 */

const styles = [
  { id: "ledger", navigation: "lib/navigation.ts" },
  { id: "docket", navigation: "lib/route.ts" },
];

async function bundle({ id, navigation }: (typeof styles)[number]) {
  const built = await build({
    root: resolve("test/router"),
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    oxc: { jsx: { runtime: "automatic", development: false } },
    resolve: {
      alias: {
        "style:navigation": resolve("styles", id, navigation),
        "style:link": resolve("styles", id, "components/link.tsx"),
      },
      dedupe: ["react", "react-dom"],
    },
    build: {
      write: false,
      minify: false,
      lib: { entry: resolve("test/router/app.tsx"), formats: ["iife"], name: "app" },
    },
  });
  const [{ output }] = [built].flat() as { output: { type: string; code?: string }[] }[] as [
    { output: { type: string; code?: string }[] },
  ];
  return output.find((one) => one.type === "chunk")?.code ?? "";
}

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch();
});
afterAll(() => browser.close());

describe.each(styles)("the router of a project with $id", { timeout: 6_000 }, (style) => {
  let script = "";
  beforeAll(async () => {
    script = await bundle(style);
  });

  const at = async (address: string, work: (page: Page) => Promise<void>) => {
    const page = await browser.newPage();
    page.setDefaultTimeout(3_000);
    const wrong: string[] = [];
    page.on("pageerror", (error) => wrong.push(String(error)));
    await page.route("**/*", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html lang="en"><body><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`,
      }),
    );
    await page.goto(`http://project.example${address}`);
    await work(page).catch((error) => {
      throw wrong.length > 0 ? new Error(wrong.join("\n")) : error;
    });
    expect(wrong).toEqual([]);
    await page.close();
  };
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
