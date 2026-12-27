import { existsSync } from "node:fs";
import { type BrowserContextOptions, chromium, type Page } from "playwright";
import { siteOf } from "../src/site.ts";
import { serveSite } from "./serve.ts";

export const sizes = {
  1440: { width: 1440, height: 900 },
  390: { width: 390, height: 844 },
};
export type Width = keyof typeof sizes;
export type Mode = "light" | "dark";

/** The built site, on this machine or at the address in LIVERY_SITE, and a browser that goes there. */
export async function openSite() {
  const built = new URL("../dist/lost.html", import.meta.url);
  const elsewhere = process.env.LIVERY_SITE?.replace(/\/$/, "");
  if (!elsewhere && !existsSync(built)) throw new Error("Build the site first: pnpm run build");
  const server = elsewhere ? undefined : await serveSite();
  const origin = elsewhere ?? server?.origin ?? "";
  const browser = await chromium.launch();
  return {
    origin,
    /** A new visitor. */
    visit: (width: Width, mode: Mode, options?: BrowserContextOptions) =>
      browser.newContext({
        baseURL: origin,
        viewport: sizes[width],
        colorScheme: mode,
        reducedMotion: "reduce",
        locale: "en-GB",
        isMobile: width === 390,
        hasTouch: width === 390,
        ...options,
      }),
    close: async () => {
      await browser.close();
      await server?.close();
    },
  };
}
export type Site = Awaited<ReturnType<typeof openSite>>;

/** Waits until the application in the stage can be seen, when the page has one. */
export async function staged(page: Page) {
  const stage = page.locator(".site-stage");
  if ((await stage.count()) === 0) return;
  await stage.scrollIntoViewIfNeeded();
  await running(page);
}

/** The same, where the page may not be scrolled: one application is there, and none goes away. */
export async function running(page: Page) {
  await page.waitForFunction(
    () =>
      document.querySelectorAll(".site-app[data-shown]").length === 1 &&
      document.querySelectorAll(".site-app[data-leaving]").length === 0,
    null,
    { timeout: 20_000 },
  );
}

/** Stops the demonstration on the first page at the end of its first act, with which the page begins. */
export async function toEnd(page: Page) {
  const back = page.locator(".site-player-keys button").first();
  do await back.click();
  while ((await page.locator(".site-demo[data-act='0']").count()) === 0);
  await running(page);
}

/** The address of a page of each kind, in both languages. */
export const kindsOf = () => [
  ...new Map(
    [...siteOf().pages]
      .filter(([, page]) => page.type !== "lost")
      .map(([address, page]) => [
        `${page.type} ${page.language} ${"what" in page ? page.what : ""}`,
        address,
      ]),
  ).values(),
];
