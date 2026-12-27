import type { Browser, BrowserContext, Locator, Page } from "playwright";
import { type Control, install, listen, type Measured, type Seen, type Tools } from "./measure.ts";
import type { State, Step } from "./project.ts";

export type Mode = "light" | "dark";
export interface Device {
  width: number;
  height: number;
  phone: boolean;
}
export const desktop: Device = { width: 1440, height: 900, phone: false };
export const phone: Device = { width: 390, height: 844, phone: true };

declare global {
  interface Window {
    __liveryWait?: number;
  }
}

/** Makes answers of a server slower, so that what stands there before them is seen. */
function slow(wait: number) {
  window.__liveryWait = wait;
  const real = window.fetch;
  window.fetch = async (...words) => {
    await new Promise((next) => setTimeout(next, window.__liveryWait));
    return real(...words);
  };
  const { send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.send = function (body) {
    setTimeout(() => send.call(this, body), window.__liveryWait);
  };
}

/**
 * A font of this machine is there before the first picture, and one from far away comes after it. So every font
 * waits here until the page was drawn without it. What moves then moves for everybody who comes for the first time.
 */
async function fontsLate(page: Page) {
  const wasDrawn = () =>
    page
      .waitForFunction(
        () => performance.getEntriesByName("first-contentful-paint").length > 0,
        undefined,
        { polling: 30, timeout: 1500 },
      )
      // A page that draws nothing without its font has nothing that could move.
      .catch(() => undefined);
  await page.route(/\.(woff2?|ttf|otf)(\?.*)?$/i, async (route) => {
    await wasDrawn();
    await new Promise((next) => setTimeout(next, 100));
    await route.continue().catch(() => undefined);
  });
}

export interface OpenOptions {
  device?: Device;
  mode?: Mode;
  /** As somebody sees it who comes for the first time from far away: the fonts come after the words. */
  first?: boolean;
  /** Kept from a first visit, so that whoever signed in stays signed in. */
  storage?: Awaited<ReturnType<BrowserContext["storageState"]>> | undefined;
}

export interface Opened {
  page: Page;
  /** Errors that the page reported since the last time this was asked. */
  errors: () => string[];
  /** Requests that would have changed something on a server and were not sent. */
  held: () => string[];
  /** From now on nothing is sent that would change something. */
  hold: () => Promise<void>;
  close: () => Promise<void>;
}

/** A page of the application in a window of its own, with nothing kept from another one. */
export async function open(
  browser: Browser,
  address: string,
  { device = desktop, mode = "light", first = false, storage }: OpenOptions = {},
): Promise<Opened> {
  const context = await browser.newContext({
    viewport: { width: device.width, height: device.height },
    colorScheme: mode,
    reducedMotion: "reduce",
    isMobile: device.phone,
    hasTouch: device.phone,
    ignoreHTTPSErrors: true,
    ...(storage && { storageState: storage }),
  });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.addInitScript(listen);
  await page.addInitScript(slow, 250);
  if (first) await fontsLate(page);
  let errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.split("\n")[0] ?? "An error"));
  page.on("dialog", (dialog) => void dialog.dismiss().catch(() => undefined));
  const asked = new Set<string>();
  const held: string[] = [];
  page.on("request", (one) => {
    if (one.method() !== "GET") asked.add(`${one.method()} ${one.url()}`);
  });
  try {
    const answer = await page.goto(address, { waitUntil: "load", timeout: 30_000 });
    if (answer && answer.status() >= 500)
      throw new Error(`the server answers with ${answer.status()}`);
    await settled(page);
  } catch (error) {
    await context.close();
    throw error;
  }
  return {
    page,
    errors: () => {
      const all = errors;
      errors = [];
      return all;
    },
    held: () => held,
    hold: async () => {
      await page.evaluate(() => {
        window.__liveryWait = 0;
      });
      await page.route("**/*", (route, request) => {
        const isRead =
          ["GET", "HEAD", "OPTIONS"].includes(request.method()) ||
          // Some applications read with a POST. What was asked while the page was loading only reads.
          (asked.has(`${request.method()} ${request.url()}`) &&
            !/\bmutation\b/.test(request.postData() ?? ""));
        if (isRead) return route.continue();
        held.push(`${request.method()} ${new URL(request.url()).pathname}`);
        return route.abort();
      });
    },
    close: () => context.close(),
  };
}

/** Waits until a page stands still: its fonts are there and nothing in it has changed for a moment. */
export const settled = (page: Page) => whileMoving(page, () => settledOnce(page));

/** Does it once more when the page went to another address in the middle of it. */
export async function whileMoving<Result>(
  page: Page,
  work: () => Promise<Result>,
  tries = 3,
): Promise<Result> {
  try {
    return await work();
  } catch (error) {
    if (tries === 0 || !/context was destroyed|because of a navigation/.test(String(error)))
      throw error;
    await page.waitForLoadState("load").catch(() => undefined);
    return whileMoving(page, work, tries - 1);
  }
}

async function settledOnce(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => undefined);
  await page
    .evaluate(async () => {
      const quiet = new Promise<void>((done) => {
        let timer = setTimeout(done, 200);
        const watch = new MutationObserver(() => {
          clearTimeout(timer);
          timer = setTimeout(done, 200);
        });
        watch.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
        });
        setTimeout(done, 3000);
      });
      await Promise.all([document.fonts.ready, quiet]);
    })
    .catch(() => undefined);
  await page.evaluate(install);
  await page.evaluate(() => window.__livery?.still());
}

/** Two pictures of the screen later, so that what was changed has been laid out and drawn. */
export const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            window.__livery?.still();
            done();
          }),
        );
      }),
  );

/** Calls one of the tools in the page. */
export async function ask<Name extends keyof Tools>(
  page: Page,
  name: Name,
  ...words: Parameters<Tools[Name]>
): Promise<ReturnType<Tools[Name]>> {
  // A step can have led to another document, in which nothing is installed yet.
  await page.evaluate(install);
  return page.evaluate(
    ([name, words]) => {
      const work = window.__livery?.[name as keyof Tools] as (...words: unknown[]) => unknown;
      return work(...(words as unknown[]));
    },
    [name, words] as const,
  ) as Promise<ReturnType<Tools[Name]>>;
}

const pressed = [
  "button",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "tab",
  "checkbox",
  "switch",
  "radio",
  "option",
  "combobox",
  "link",
] as const;
const filled = ["textbox", "searchbox", "combobox", "spinbutton"] as const;

/** What has one of the roles and this name. It can come a moment later, after the step before. */
async function named(page: Page, roles: readonly string[], name: string): Promise<Locator[]> {
  for (let tries = 0; tries < 10; tries++) {
    for (const exact of [true, false]) {
      const all: Locator[] = [];
      for (const role of roles) {
        const found = page.getByRole(role as "button", { name, exact });
        const count = await found.count();
        for (let index = 0; index < count; index++) all.push(found.nth(index));
      }
      if (all.length > 0) return all;
    }
    await page.waitForTimeout(150);
  }
  return [];
}

export const wordsOf = (step: Step) =>
  typeof step === "string"
    ? `"${step}"`
    : "press" in step
      ? `"${step.press}"${step.number ? ` no. ${step.number}` : ""}`
      : "fill" in step
        ? `"${step.with}" in "${step.fill}"`
        : `the key ${step.key}`;

/** Takes a step that somebody wrote down. It says so when the name was not enough to know which thing is meant. */
export async function take(page: Page, step: Step): Promise<string | undefined> {
  let unsure: string | undefined;
  if (typeof step === "string" || "press" in step) {
    const [name, number] = typeof step === "string" ? [step] : [step.press, step.number];
    const all = await named(page, pressed, name);
    const one = all[(number ?? 1) - 1];
    if (!one) throw new Error(`nothing that can be pressed is named "${name}"`);
    if (!number && all.length > 1)
      unsure = `${all.length} things are named "${name}", and the first was pressed`;
    await one.click();
  } else if ("fill" in step) {
    const [one] = await named(page, filled, step.fill);
    const field = one ?? page.getByLabel(step.fill).first();
    if ((await field.count()) === 0) throw new Error(`no field is named "${step.fill}"`);
    if (await field.evaluate((it) => it instanceof HTMLSelectElement))
      await field.selectOption({ label: step.with });
    else await field.fill(step.with);
  } else await page.keyboard.press(step.key);
  await settled(page);
  return unsure;
}

/** Presses something that was found on this page when it was opened before. */
export async function pressAgain({ page }: Opened, one: Control): Promise<boolean> {
  const here = await ask(page, "controls");
  const same =
    here.find((it) => it.path === one.path && it.key === one.key) ??
    here.find((it) => it.key === one.key);
  if (!same) return false;
  await page.locator(same.path).first().click({ timeout: 2500 });
  await settled(page);
  return true;
}

export type Way = { address: string; steps: Step[] } | { address: string; paths: string[] };

/** What is different after a step. Nothing, another page, a surface over the page, or something in it. */
export function changeOf(before: Seen, after: Seen): "none" | "page" | "layer" | "words" {
  if (before.url.split("#")[0] !== after.url.split("#")[0]) return "page";
  if (after.layers.some((one) => !before.layers.includes(one))) return "layer";
  return before.words === after.words ? "none" : "words";
}

export type { Control, Measured, Seen, State };
