import type { Browser, BrowserContext, Locator, Page } from "playwright";
import { type Guard, type GuardWishes, guard } from "./held.ts";
import { Loading, watch } from "./idle.ts";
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

/**
 * A font of this machine is there before the first picture, and one from far away comes after it. So every font
 * waits here until the page was drawn without it. What moves then moves for everybody who comes for the first time.
 * A font that the document asks for in advance does not wait, because that is what a project can do about it.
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
  const isInAdvance = (url: string) =>
    page
      .evaluate(
        (url) =>
          [...document.querySelectorAll<HTMLLinkElement>("link[rel~=preload][as=font]")].some(
            (one) => one.href === url,
          ),
        url,
      )
      .catch(() => false);
  await page.route(/\.(woff2?|ttf|otf)(\?.*)?$/i, async (route) => {
    if (!(await isInAdvance(route.request().url()))) {
      await wasDrawn();
      await new Promise((next) => setTimeout(next, 100));
    }
    await route.continue().catch(() => undefined);
  });
}

export interface OpenOptions extends GuardWishes {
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
  /** Calls this with every request that would change something, held back or not. */
  listen: Guard["listen"];
  /** From now on an answer of the server comes at once, and is not held back for what stands there before it. */
  atOnce: () => Promise<void>;
  close: () => Promise<void>;
}

/**
 * A page of the application in a window of its own, with nothing kept from another one. Nothing that would change
 * something on a server gets there.
 */
export async function open(
  browser: Browser,
  address: string,
  { device = desktop, mode = "light", first = false, storage, ...wishes }: OpenOptions = {},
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
  const own = await guard(context, wishes);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.addInitScript(listen);
  await watched(page, 250);
  await page.addInitScript(install);
  if (first) await fontsLate(page);
  let errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.split("\n")[0] ?? "An error"));
  page.on("dialog", (dialog) => void dialog.dismiss().catch(() => undefined));
  try {
    const answer = await page.goto(address, { waitUntil: "load", timeout: 30_000 });
    if (answer && answer.status() >= 500)
      throw new Error(`the server answers with ${answer.status()}`);
    await settled(page);
  } catch (error) {
    await context.close();
    throw error;
  }
  own.stands();
  return {
    page,
    errors: () => {
      const all = errors;
      errors = [];
      return all;
    },
    held: () => own.held,
    listen: own.listen,
    atOnce: () =>
      page.evaluate(() => {
        if (window.__liveryWatch) window.__liveryWatch.wait = 0;
      }),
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

const loadings = new WeakMap<Page, Loading>();
/** Lets `settled` know what this page is still doing. Answers of a server come later by `wait`. */
export async function watched(page: Page, wait = 0) {
  await page.addInitScript(watch, wait);
  loadings.set(page, new Loading(page));
}

/** Nobody waits longer than this for a page that never stands still. */
const longest = 4000;

async function settledOnce(page: Page) {
  const loading = loadings.get(page);
  // A page that was not opened here has nothing that watches it.
  if (!loading)
    await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => undefined);
  await page.evaluate(watch, 0);
  await page.evaluate(install);
  const end = Date.now() + longest;
  while (Date.now() < end) {
    if (loading && !(await loading.done(end - Date.now()))) loading.forget();
    const quiet = loading?.quiet ?? 200;
    await page.evaluate(
      async (wishes) => {
        // Many things are taken away only when their animation has ended, so it waits for what comes after that too.
        for (let tries = 0; tries < 3; tries++) {
          await window.__liveryWatch?.idle(wishes);
          if (!window.__livery?.still()) return;
        }
      },
      { quiet, frames: 3, most: Math.max(200, end - Date.now()) },
    );
    if (!loading || loading.isDone) return;
  }
}

/** Two presses within half a second are a double click, and some applications take the second one for nothing. */
const apart = 500;
const rests = new WeakMap<Page, number>();
/** Presses something as soon as a person could after the last press, and waits until the page stands still. */
export async function press(place: Locator, timeout = 5000) {
  const page = place.page();
  const early = apart - (Date.now() - (rests.get(page) ?? 0));
  if (early > 0) await page.waitForTimeout(early);
  await ask(page, "remember");
  await place.click({ timeout });
  await settled(page);
  rests.set(page, Date.now());
}

/** After the size of the window has changed: components that measure themselves draw themselves anew after that. */
export const redrawn = (page: Page) =>
  page.evaluate(async () => {
    await window.__liveryWatch?.idle({ quiet: 0, frames: 2, most: 1000 });
    window.__livery?.still();
  });

/** One frame later, so that what was changed has been laid out, and what measures itself has been told. */
export const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = () => {
            window.__livery?.still();
            done();
          };
          port2.postMessage(0);
        });
      }),
  );

/** Calls one of the tools in the page. */
export async function ask<Name extends keyof Tools>(
  page: Page,
  name: Name,
  ...words: Parameters<Tools[Name]>
): Promise<ReturnType<Tools[Name]>> {
  const call = () =>
    page.evaluate(
      ([name, words]) => {
        const work = window.__livery?.[name as keyof Tools] as (...words: unknown[]) => unknown;
        return work ? { result: work(...(words as unknown[])) } : undefined;
      },
      [name, words] as const,
    ) as Promise<{ result: ReturnType<Tools[Name]> } | undefined>;
  const first = await call();
  if (first) return first.result;
  // A page that was opened by somebody else has no tools yet.
  await page.evaluate(install);
  return ((await call()) as { result: ReturnType<Tools[Name]> }).result;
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
    await press(one);
    return unsure;
  }
  if ("fill" in step) {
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
  await press(page.locator(same.path).first(), 2500);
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
