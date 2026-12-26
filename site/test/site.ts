// What the tests of the built site share: where it is, and a browser that listens for complaints.
import { globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type Browser,
  type BrowserContextOptions,
  chromium,
  type Page,
  type Request,
} from "playwright";
import { type PreviewServer, preview } from "vite";
import { afterAll, beforeAll } from "vitest";
import { order } from "../src/order.ts";

/** The image that is about to be published, when it is running. Otherwise Vite serves the build. */
export const published = process.env.LIVERY_SITE;

export const repository = fileURLToPath(new URL("../..", import.meta.url));

interface Style {
  readonly name: string;
  readonly title: string;
}
const rank = (name: string) => (order.includes(name) ? order.indexOf(name) : order.length);

/** The styles that are in the repository, the usual one first. The tests hold for any of them. */
export const styles: readonly Style[] = globSync("styles/*/manifest.json", { cwd: repository })
  .map((file) => ({
    name: basename(dirname(file)),
    title: JSON.parse(readFileSync(join(repository, file), "utf8")).title as string,
  }))
  .sort((one, other) => rank(one.name) - rank(other.name));
const [first, second] = styles;
if (!first) throw new Error("There is no style to test the site with.");

const none: Style = { name: "base", title: "No style" };
/** What the site wears at first, and what else its switch offers. */
export const usual = first;
export const other = second ?? none;

export interface Opened {
  readonly page: Page;
  /** What the browser has complained about, refusals of the Content-Security-Policy included. */
  readonly problems: readonly string[];
}

export const phone: BrowserContextOptions = {
  viewport: { width: 360, height: 740 },
  hasTouch: true,
  isMobile: true,
};

interface Asked {
  /** What a page has asked for and not got yet. */
  readonly open: Set<Request>;
  /** When it has asked or got something for the last time. */
  last: number;
}

const asked = new WeakMap<Page, Asked>();
function watchRequests(page: Page): void {
  const all: Asked = { open: new Set(), last: Date.now() };
  asked.set(page, all);
  const note = (request: Request, isOpen: boolean) => {
    all.last = Date.now();
    if (isOpen) all.open.add(request);
    else all.open.delete(request);
  };
  page.on("request", (request) => note(request, true));
  page.on("requestfinished", (request) => note(request, false));
  page.on("requestfailed", (request) => note(request, false));
}

/**
 * Waits until a page has loaded and has asked for nothing during half a second. `networkidle` of
 * Playwright says the same, but never does when a slow machine has rested that long before the HTML
 * was read: what the page asks for after that takes the word back, and nobody gives it again.
 */
export async function quiet(page: Page): Promise<void> {
  const all = asked.get(page);
  if (!all) throw new Error("Nobody has watched what this page asks for: use open()");
  await page.waitForLoadState("load");
  const start = Date.now();
  while (all.open.size > 0 || Date.now() - Math.max(all.last, start) < 500) {
    if (Date.now() - start > 30_000) {
      throw new Error(`The page still asks for ${[...all.open].map((one) => one.url())}`);
    }
    await page.waitForTimeout(50);
  }
}

/** Lets the processor of a page work so many times slower. */
async function slowDown(page: Page, rate: number): Promise<void> {
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate });
}

/** Milliseconds for a piece of work of the usual kind: small objects, lists and texts. */
const work = (page: Page) =>
  page.evaluate(() => {
    const once = () => {
      const begin = performance.now();
      const all = new Map<string, number[]>();
      for (let index = 0; index < 100_000; index++) {
        const key = `key ${(index * 7919) % 4001}`;
        all.set(key, [...(all.get(key) ?? []), index].slice(-4));
        JSON.stringify(all.get(key));
      }
      return performance.now() - begin;
    };
    const [, , middle = 0] = Array.from({ length: 5 }, once).sort((one, other) => one - other);
    return middle;
  });

/**
 * Makes a page as slow as on a cheap phone, where that piece of work takes 80 ms. A fast machine does
 * it in 10. A server that has several things to do is slow already, and gets only what is missing.
 */
export async function likeOnPhone(page: Page): Promise<void> {
  await slowDown(page, Math.min(8, Math.max(1, 80 / (await work(page)))));
}

/** `LIVERY_SLOW=6` runs all of the tests on such a machine. */
const slow = Number(process.env.LIVERY_SLOW ?? 1);

/** Starts what a file of tests needs, and stops it afterwards. */
export function useSite() {
  let server: PreviewServer | undefined;
  let browser: Browser;
  let origin = published ?? "";
  beforeAll(async () => {
    browser = await chromium.launch();
    if (published) return;
    const root = fileURLToPath(new URL("..", import.meta.url));
    server = await preview({ root, logLevel: "error", preview: { port: 0 } });
    origin = server.resolvedUrls?.local[0]?.replace(/\/$/, "") ?? "";
  });
  afterAll(async () => {
    await Promise.all([browser?.close(), server?.close()]);
  });

  /** Opens an address on a device that has never been here, and closes it when `look` is done. */
  return async function open(
    path: string,
    look: (opened: Opened) => Promise<void>,
    device: BrowserContextOptions = {},
  ): Promise<void> {
    const context = await browser.newContext({ locale: "en-US", ...device });
    try {
      const page = await context.newPage();
      watchRequests(page);
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(error.message));
      if (slow > 1) await slowDown(page, slow);
      await page.goto(origin + path);
      await look({ page, problems });
    } finally {
      await context.close();
    }
  };
}
