import type { Browser, BrowserContext, Locator, Page } from "playwright";
import { Arrivals, type Missing } from "./arrivals.ts";
import { type Guard, type GuardWishes, guard } from "./held.ts";
import { Loading, type Watching, watch } from "./idle.ts";
import {
  type Control,
  install,
  listen,
  type Measured,
  type Seen,
  type Tools,
  windows,
} from "./measure.ts";
import { takeOption } from "./options.ts";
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

/**
 * A style sheet that a script asks for while the page runs. A script that comes beside it can be there first, and
 * draw with what stood there before. Which of the two is first is chance, so here the sheet always comes after what
 * the scripts do. An application that waits for its sheet looks the same then.
 */
async function sheetsLate(page: Page, loading: Loading) {
  let isLoaded = false;
  page.on("load", () => {
    isLoaded = true;
  });
  page.on("request", (one) => {
    if (one.isNavigationRequest() && one.frame() === page.mainFrame()) isLoaded = false;
  });
  await page.route(/\.css(\?.*)?$/i, async (route) => {
    for (let tries = 0; isLoaded && tries < 40; tries++) {
      await new Promise((next) => setTimeout(next, 50));
      if (loading.hasScripts) continue;
      const wishes = { quiet: 80, frames: 2, most: 500 };
      await page.evaluate((one) => window.__liveryWatch?.idle(one), wishes).catch(() => undefined);
      if (!loading.hasScripts) break;
    }
    await route.fallback().catch(() => undefined);
  });
}

/** Of several requests that a page has made, the one that is answered next. */
export type Turn = "first" | "last";
/** However often a page asks for something, it does not take longer than this. */
const longestInTurn = 15_000;

/**
 * Answers what a page asks for one after the other, each when the page has come to rest without it. A server answers
 * in another order each time, and what moves when a part comes depends on what stands there already. It says whether
 * the order could be another one.
 */
async function inTurn(page: Page, turn: Turn): Promise<boolean> {
  const end = Date.now() + longestInTurn;
  let most = 0;
  while (Date.now() < end) {
    await settled(page);
    const many = await whileMoving(page, () =>
      page.evaluate((turn) => window.__liveryWatch?.next(turn) ?? 0, turn),
    );
    most = Math.max(most, many);
    if (many === 0) break;
  }
  await whileMoving(page, () => page.evaluate(() => window.__liveryWatch?.open()));
  await settled(page);
  return most > 1;
}

export interface OpenOptions extends GuardWishes {
  device?: Device;
  mode?: Mode;
  /**
   * As somebody sees it who comes for the first time from far away: the fonts come after the words, and what the page
   * asks for comes one after the other, that first which was asked for first, or that which was asked for last.
   */
  first?: Turn | undefined;
  /** What the page wants to do by itself in a second or later does not happen. */
  isHeld?: boolean;
  /** Kept from a first visit, so that whoever signed in stays signed in. */
  storage?: Awaited<ReturnType<BrowserContext["storageState"]>> | undefined;
  /** Follows the page from before it opens. What it gives back is called before the window closes. */
  follow?: ((page: Page) => Promise<() => Promise<void>>) | undefined;
}

export interface Opened {
  page: Page;
  /** Of a first visit: something was asked for while something else had no answer yet. */
  hasTurns: boolean;
  /** Errors that the page reported since the last time this was asked. */
  errors: () => string[];
  /** Requests that would have changed something on a server and were not sent. */
  held: () => string[];
  /** Calls this with every request that would change something, held back or not. */
  listen: Guard["listen"];
  /** Fonts, style sheets and scripts that the page needs and has not got. `fonts` are those of the style. */
  missing: (fonts: string[]) => Promise<Missing[]>;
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
  { device = desktop, mode = "light", first, isHeld, storage, follow, ...wishes }: OpenOptions = {},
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
  await page.addInitScript(windows);
  const loading = await watched(page, {
    wait: 250,
    ...(isHeld && { isHeld }),
    ...(first && { isInTurn: true }),
  });
  await sheetsLate(page, loading);
  const arrivals = new Arrivals(page, own.isHeld);
  await page.addInitScript(install);
  if (first) await fontsLate(page);
  const followed = await follow?.(page);
  const close = async () => {
    await followed?.();
    await context.close();
  };
  let errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message.split("\n")[0] ?? "An error"));
  page.on("dialog", (dialog) => void dialog.dismiss().catch(() => undefined));
  let hasTurns = false;
  try {
    const answer = await page.goto(address, { waitUntil: "load", timeout: 30_000 });
    if (answer && answer.status() >= 500)
      throw new Error(`the server answers with ${answer.status()}`);
    if (first) hasTurns = await inTurn(page, first);
    else await settled(page);
    await whileMoving(page, () =>
      page.evaluate(() => {
        if (window.__liveryWatch) window.__liveryWatch.patience = 500;
      }),
    );
  } catch (error) {
    await close();
    throw error;
  }
  own.stands();
  return {
    page,
    hasTurns,
    errors: () => {
      const all = errors;
      errors = [];
      return all;
    },
    held: () => own.held,
    listen: own.listen,
    missing: (fonts) => arrivals.missing(fonts),
    atOnce: () =>
      page.evaluate(() => {
        if (window.__liveryWatch) window.__liveryWatch.wait = 0;
      }),
    close,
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
/** Lets `settled` know what this page is still doing. */
export async function watched(page: Page, watching: Watching = { wait: 0 }): Promise<Loading> {
  await page.addInitScript(watch, watching);
  const loading = new Loading(page);
  loadings.set(page, loading);
  return loading;
}

/** Nobody waits longer than this for a page that never stands still. */
const longest = 4000;

async function settledOnce(page: Page) {
  const loading = loadings.get(page);
  // A page that was not opened here has nothing that watches it.
  if (!loading)
    await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => undefined);
  await page.evaluate(watch, { wait: 0 });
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

/**
 * Gives the window another size, and says whether the page shows the same after it. The size of a window that fills
 * the screen cannot be changed. So the page leaves the screen for that moment and fills it again, as it does on a
 * smaller screen.
 */
export async function resize(page: Page, width: number, height: number): Promise<boolean> {
  const isFull = await page.evaluate(() => document.fullscreenElement !== null);
  const full = isFull ? await page.evaluateHandle(() => document.fullscreenElement) : undefined;
  if (full) await page.evaluate(() => document.exitFullscreen());
  await page.setViewportSize({ width, height });
  const isBack =
    !full ||
    (await full.evaluate(
      (one) =>
        one?.requestFullscreen().then(
          () => true,
          () => false,
        ) ?? false,
    ));
  await redrawn(page);
  return isBack;
}

/** After the size of the window has changed: components that measure themselves draw themselves anew after that. */
const redrawn = (page: Page) =>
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

/** Something with a name, and what it is: its role, or for a field what is put into it. */
interface Named {
  one: Locator;
  kind: string;
}

/** What has one of the roles and this name. It can come a moment later, after the step before. */
async function named(
  page: Page,
  roles: readonly string[],
  name: string,
  most = 10,
): Promise<Named[]> {
  for (let tries = 0; tries < most; tries++) {
    for (const exact of [true, false]) {
      const all: Named[] = [];
      for (const kind of roles) {
        const found = page.getByRole(kind as "button", { name, exact });
        const count = await found.count();
        for (let index = 0; index < count; index++) all.push({ one: found.nth(index), kind });
      }
      if (all.length > 0) return all;
    }
    if (tries < most - 1) await page.waitForTimeout(150);
  }
  return [];
}

/** The step that presses it once more, or chooses it, whoever reads the step. */
export const pressOf = ({
  name,
  number,
  option,
}: Pick<Control, "name" | "number" | "option">): Step =>
  option ? { fill: option.of, with: name } : number ? { press: name, number } : name;

export const wordsOf = (step: Step) =>
  typeof step === "string"
    ? `"${step}"`
    : "press" in step
      ? `"${step.press}"${step.number ? ` no. ${step.number}` : ""}`
      : "fill" in step
        ? `"${step.with}" in "${step.fill}"${step.number ? ` no. ${step.number}` : ""}`
        : `the key ${step.key}`;

/**
 * What stands in front: in an open list or dialog, or else in what a press has put into the page. The button that opens
 * a form and the one that sends it often have one name, and nobody gets to the first while the form is open.
 */
async function inFront(all: Named[]): Promise<Named[]> {
  if (all.length < 2) return all;
  const ranks = await Promise.all(
    all.map(({ one }) =>
      one.evaluate((it) => {
        const over = [
          ...document.querySelectorAll(
            "[role=dialog], [role=alertdialog], dialog[open], [role=menu], [role=listbox]",
          ),
        ].filter((layer) => layer.checkVisibility({ visibilityProperty: true }));
        // A list of choices in a dialog lies over the dialog, wherever in the page it stands.
        const at = over.findLastIndex((layer) => layer.contains(it));
        if (at >= 0) return over.length - at;
        return over.length + (window.__livery?.opened()?.contains(it) ? 1 : 2);
      }),
    ),
  );
  return all.filter((_, at) => ranks[at] === Math.min(...ranks));
}

/** Every field in front with this name, in the order in which they stand on the page. */
async function fieldsNamed(page: Page, name: string, most?: number): Promise<Named[]> {
  let found = await named(page, filled, name, most);
  if (found.length === 0) found = await named(page, ["radiogroup", "group"], name, 1);
  if (found.length === 0) {
    // The unit beside an amount can have its label, and a name of its own that the browser does not say.
    const all = page.getByLabel(name).or(page.locator(`[aria-label=${JSON.stringify(name)}]`));
    found = (await all.all()).map((one) => ({ one, kind: "" }));
  }
  const seen = await Promise.all(
    (await inFront(found)).map(async ({ one }) => ({
      one,
      ...(await one.evaluate((it) => ({
        at: [...document.querySelectorAll("*")].indexOf(it),
        kind: it.matches("select, [role=combobox], [role=radiogroup], [role=group], fieldset")
          ? "choice"
          : it.matches("[type=number], [type=range], [role=spinbutton], [role=slider]")
            ? "number"
            : "text",
      }))),
    })),
  );
  return seen.sort((one, other) => one.at - other.at);
}

/** Which one of the fields with this name it is, counted from one. Nothing when the name is enough to find it. */
export async function numberOf(
  page: Page,
  name: string,
  place: Locator,
): Promise<number | undefined> {
  const all = await fieldsNamed(page, name, 1);
  if (all.length < 2) return undefined;
  const own = await place.elementHandle({ timeout: 1000 });
  const same = await Promise.all(all.map(({ one }) => one.evaluate((it, own) => it === own, own)));
  return same.indexOf(true) + 1 || undefined;
}

/** Which control a step meant: of what kind it was, and which one of those of its kind that had its name. */
export interface Meant {
  kind: string;
  number: number;
  of: number;
}

/** What a step means on the page as it is. */
interface Found {
  /** The name was not enough to know which thing is meant. */
  unsure?: string;
  /** Not even what was known from before says which one is meant. */
  doubt?: string;
  meant?: Meant;
  take: () => Promise<void>;
}

/**
 * The one that is meant among several with one name. As long as there are as many of its kind as before, it is the one
 * at its place. Something that is written or pressed can have become another kind of it, and stays no choice.
 */
function pick(all: Named[], before?: Meant, number?: number): { one?: Named; isSure: boolean } {
  if (all.length < 2) return { one: all[0], isSure: true };
  if (before) {
    const isChoice = (kind: string) => kind === "choice";
    const same = all.filter((one) => one.kind === before.kind);
    const alike = all.filter((one) => isChoice(one.kind) === isChoice(before.kind));
    const own = same.length > 0 ? same : alike;
    return {
      one: own[before.number - 1] ?? own.at(-1) ?? all[0],
      isSure: own.length === 1 || own.length === before.of,
    };
  }
  // Where another interface has fewer of that name left, the number says nothing any more.
  if (number) return { one: all[number - 1] ?? all.at(-1), isSure: number <= all.length };
  return { one: all[0], isSure: false };
}

function meantBy(one: Named, all: Named[]): Meant {
  const same = all.filter((it) => it.kind === one.kind);
  return { kind: one.kind, number: same.indexOf(one) + 1, of: same.length };
}

/** Why something that is there could not be pressed, in words that say what to do about it. */
async function pressOne(one: Locator, name: string) {
  try {
    await press(one);
  } catch (error) {
    if (!/Timeout/.test((error as Error).message)) throw error;
    const isOff = await one.isDisabled({ timeout: 500 }).catch(() => false);
    throw new Error(
      isOff
        ? `"${name}" is there and stays switched off, so something before it is still missing`
        : `"${name}" is there and no pointer gets to it, because something lies over it or it is outside of the window`,
    );
  }
}

/** Takes the choice with this name in a field, whatever the field is made of. */
async function chooseIn(page: Page, field: Locator, wanted: string) {
  const isOneOf = (roles: string) => field.evaluate((it, roles) => it.matches(roles), roles);
  if (await isOneOf("select")) {
    await field.selectOption({ label: wanted });
    return;
  }
  if (!(await isOneOf("[role=radiogroup], [role=group], fieldset"))) {
    await press(field);
    const [option] = await named(page, ["option", "menuitemradio", "menuitem"], wanted);
    if (option) {
      await press(option.one);
      return;
    }
    throw new Error(`"${wanted}" is none of its choices`);
  }
  for (const role of ["radio", "button", "checkbox"] as const) {
    const [exact, near] = [true, false].map((exact) =>
      field.getByRole(role, { name: wanted, exact }).first(),
    );
    for (const one of [exact, near])
      if (one && (await one.count()) > 0) {
        await press(one);
        return;
      }
  }
  throw new Error(`"${wanted}" is none of its choices`);
}

/** Whether words can be typed into it. */
const isTyped = (field: Locator) =>
  field.evaluate(
    (it) =>
      it.matches("input:not([type=radio], [type=checkbox], [readonly]), textarea") ||
      (it as HTMLElement).isContentEditable,
  );
const plainOf = (text: string | null) => (text ?? "").replace(/\s+/g, " ").trim();

const doubtOf = (many: number, name: string, what: string) =>
  `${many} ${what} are named "${name}", and nothing says which of them is meant`;

/** Finds what a step means and does nothing yet. `before` is what it meant when the record was made. */
export async function find(page: Page, step: Step, before?: Meant): Promise<Found> {
  if (typeof step === "string" || "press" in step) {
    const [name, number] = typeof step === "string" ? [step] : [step.press, step.number];
    const all = await named(page, pressed, name);
    const front = number ? all : await inFront(all);
    const { one: found, isSure } = pick(front, number ? undefined : before, number);
    if (!found) throw new Error(`nothing that can be pressed is named "${name}"`);
    return {
      meant: meantBy(found, front),
      ...((number ? all.length < number : all.length > 1) && {
        unsure: `${all.length > 1 ? `${all.length} things are` : "only one thing is"} named "${name}", and ${number ? "the last" : found === all[0] ? "the first" : "the one in front"} was pressed`,
      }),
      ...(!isSure && { doubt: doubtOf(front.length, name, "things") }),
      take: () => pressStep(page, found.one, name),
    };
  }
  if ("fill" in step) {
    const { fill: name, number, with: value } = step;
    const all = await fieldsNamed(page, name);
    const { one: found, isSure } = pick(all, before, number);
    if (!found) throw new Error(`no field is named "${name}"`);
    return {
      meant: meantBy(found, all),
      ...(!isSure && { doubt: doubtOf(all.length, name, "fields") }),
      async take() {
        if (await isTyped(found.one)) await found.one.fill(value);
        else await chooseIn(page, found.one, value);
        await settled(page);
      },
    };
  }
  return {
    async take() {
      await page.keyboard.press(step.key);
      await settled(page);
    },
  };
}

async function pressStep(page: Page, one: Locator, name: string) {
  // The list of a field that the browser draws cannot be pressed, and its entries are chosen in the field.
  const list = one.locator("xpath=ancestor::select");
  if (await one.evaluate((it) => it instanceof HTMLOptionElement)) {
    await list.selectOption({ label: plainOf(await one.textContent()) });
    await settled(page);
  } else if (await one.evaluate((it) => it instanceof HTMLSelectElement)) await one.focus();
  else await pressOne(one, name);
}

/** Takes a step that somebody wrote down. It says so when the name was not enough to know which thing is meant. */
export async function take(page: Page, step: Step): Promise<string | undefined> {
  const found = await find(page, step);
  await found.take();
  return found.unsure;
}

/**
 * What leads to a state is not on the page any more. The page is the same, and something behind it has changed since
 * it was seen there, such as which of its tabs is the first one.
 */
export class Gone extends Error {
  constructor({ name }: Pick<Control, "name">) {
    super(`"${name}" was not there any more`);
  }
}

/** Presses something that was found on this page when it was opened before. */
export async function pressAgain({ page }: Opened, one: Control): Promise<boolean> {
  if (one.option) {
    const isThere = await takeOption(page, one.option);
    await settled(page);
    return isThere;
  }
  const here = await ask(page, "controls");
  const same =
    here.find((it) => it.path === one.path && it.key === one.key) ??
    (one.number
      ? here.filter((it) => it.name === one.name)[one.number - 1]
      : here.find((it) => it.key === one.key));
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
