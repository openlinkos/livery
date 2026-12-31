import { mkdirSync, rmSync } from "node:fs";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import type { ElementHandle, Locator, Page } from "playwright";
import type { Asked } from "./behind.ts";
import { NotLooked, openBrowser, type Running, runningOf } from "./browser.ts";
import {
  type Census,
  canOn,
  type KnownForm,
  type ListSeen,
  readPage,
  takeCensus,
} from "./census.ts";
import {
  type Explored,
  explore,
  type Known,
  missing,
  mostAlike,
  notPressed,
  type NotLooked as Open,
  type Reached,
  type Stop,
  workers,
} from "./explore.ts";
import { type Facts, factsOf, inTurn, type Learned, nothingLearned } from "./facts.ts";
import { complaintsOf, fillIn, goOn, valuesIn } from "./fill.ts";
import type { FirstAnswers } from "./firsts.ts";
import { type Held, together } from "./held.ts";
import type { Control } from "./measure.ts";
import {
  type Choice,
  type Chosen,
  choicesOf,
  choicesOn,
  isAway,
  type Option,
  unnamed,
} from "./options.ts";
import { countPage, type PageCount } from "./page.ts";
import { Work } from "./progress.ts";
import { type ProjectFile, readProject, type Step } from "./project.ts";
import { routesOf } from "./routes.ts";
import { list } from "./say.ts";
import { isSameLabel, plain } from "./summary.ts";
import {
  type Answer,
  hasOneOf,
  isBare,
  listsOf,
  move,
  stoppedBy,
  type Tick,
  type Tried,
  tickIn,
  triedIn,
} from "./ticks.ts";
import type { Trace } from "./trace.ts";
import {
  ask,
  type Device,
  desktop,
  Gone,
  type Opened,
  phone,
  pressAgain,
  press as pressAt,
  settled,
} from "./visit.ts";
import { drawnWith } from "./which.ts";

/** One page, or what it shows after something was pressed, and what was found there. */
export interface Place {
  name: string;
  address: string;
  /** The address without the names of objects. */
  shape: string;
  width: number;
  kind: "page" | "layer" | "words";
  /** Which recipe a page is, as far as it can be told. */
  recipe?: string;
  steps: string[];
  chain: Control[];
  census: Census;
  names: PageCount;
  /** Every text that can be read on it. */
  words: string[];
  /** Of the prefixes that were asked for, those that classes on it have. */
  drawn: string[];
}

/** The order in which a list stands after the head of a column was pressed. */
export interface Order {
  shape: string;
  width: number;
  label: string;
  rows: string[];
  /** The words of that column, by the address of the row. */
  values: Record<string, string>;
  groups: number;
}

/** States whose count is said with nought, when a search has left one record. */
export interface Noughts {
  shape: string;
  width: number;
  labels: string[];
  /** How many states have a count while everything is shown. */
  of: number;
}

/** What came of a form when its button was pressed. */
export interface Effect {
  /** Requests that change something, with the names of what they carry. */
  sends: string[];
  /** What is kept in the browser. */
  keeps: string[];
  /** The same, while the form was still being filled in. The button has no part in it. */
  typing: { sends: string[]; keeps: string[] };
  /** The page on which one is afterwards. */
  goes: string;
  /** The address is another one than before. For a filter only what stands after its question mark is. */
  moves: boolean;
  /** That address, below the start of the application, with the names of what stands after its question mark. */
  to?: string;
  /** Fields whose words can be read afterwards. */
  reads: string[];
  /** What the page says that it has done, such as "Settings saved". */
  says: string[];
}

export interface Submit {
  title: string;
  address: string;
  shape: string;
  /** Of the window in which it was sent. */
  width: number;
  chain: Control[];
  button: string;
  labels: string[];
  /** Fields that the form asks for when it is sent empty. */
  asks: string[];
  effect?: Effect;
  /** What was put in, for whoever wants to do the same by hand. */
  steps: Step[];
  /** Words that were typed and can be read afterwards. */
  said: string[];
  /** Why it could not be sent. */
  why?: string;
  /**
   * Its button could be pressed while something was missing. Then nothing happened, and nothing said what is missing.
   */
  silent?: boolean;
  /**
   * The fields in which nothing stood when the button was pressed the first times, and whether the form went out all
   * the same. A field that has something in it from the start is not here, and nor is one that the form has named.
   */
  empty?: { labels: string[]; isSent: boolean };
  /**
   * Its lists in which any number of entries can be ticked, and whether it goes out while nothing is ticked there. A
   * record of an earlier version does not say it.
   */
  ticks?: Tick[];
  /** Nothing went out, and there is a control in which something may have to be ticked and could not be. */
  stopped?: string;
  /** Its button is there, and nobody gets to it with a pointer. */
  outOfReach?: boolean;
  /** Why nobody can say from here whether the button still works: made to do nothing, it looked the same. */
  unproven?: string;
}

/** A choice whose options were not all chosen, so nobody knows which fields they bring. */
export interface Untried extends Omit<Choice, "key"> {
  shape: string;
  why: string;
}

/** A form as it was sent, as far as it is needed to send the same one again in another interface. */
export type Sent = Pick<Submit, "title" | "button" | "labels" | "steps">;

export interface Gathered {
  places: Place[];
  pages: string[];
  /** Addresses that something leads to when it is pressed, and that is no link. */
  reached: Reached[];
  /** The addresses with the same page behind them, by address. */
  shapes: Record<string, string>;
  orders: Order[];
  noughts: Noughts[];
  submits: Submit[];
  untried: Untried[];
  facts: Facts;
  /** Which lists the pages were given. Of an interface that is compared nobody needs it. */
  asked: Asked;
  notLooked: Open[];
  /** The shapes of pages on which something was not pressed, because enough states were open already. */
  unpressed: string[];
  /** What was kept from the server. */
  held: Held;
  /** Said in the report, so that nobody wonders which application was looked at. */
  how: string;
  /** How many files a page is loaded in, at most. */
  files: number;
  /** What a later run has to know when it looks at some of the pages again. */
  known: Omit<Known, "around"> & { around: Record<string, string>; learned: Learned };
}

/** What an earlier run has gathered, and the kinds of pages that are looked at again. The others stay as they are. */
export interface Earlier {
  gathered: Gathered;
  shapes: string[];
}

export interface GatherWishes {
  url?: string | undefined;
  /** The folders of the source, without those of the styles. */
  source: string[];
  style: string[];
  /** Addresses that have to be opened, and the pages that they belong to. */
  first?: Record<string, string>;
  /** The forms of the interface before that were sent, with what was put into them. */
  sent?: Sent[];
  /** What the interface before showed, and where. */
  shown?: Facts;
  /** The forms of the interface before: their titles, the kinds of pages they stood on, and their fields. */
  forms?: { title: string; shapes: string[]; labels: string[] }[];
  /** Only pages and what a press opens on them, for a plan. */
  few?: boolean;
  /** The components of the style of now, by the recipe that they draw. */
  recipes?: Record<string, string>;
  /** Where a picture of every page is put. */
  pictures?: string;
  /** Prefixes of the classes of styles, to see with which of them a page is drawn. */
  prefixes?: string[];
  /** Called when all pages were opened, before anything is done that takes longer. It can end the work. */
  opened?: (pages: Pick<Place, "address" | "drawn">[]) => void;
  /** Is told which part of the work begins and how far it is. */
  work?: Work;
  most?: number | undefined;
  /** Writes down which files of the source run on each page. */
  trace?: Trace | undefined;
  earlier?: Earlier | undefined;
  /** What the server has answered first, for every page that asks for the same. */
  answers?: FirstAnswers | undefined;
}

export const devices: Device[] = [desktop, phone];
const nothing: Facts = { facts: [], measured: [], notLooked: [] };

/** How many pages are loaded at once. Most of a load is waiting until the page stands still, and not work. */
const loads = Math.min(12, Math.max(4, availableParallelism()));

/** A page that is loaded in more files than this comes from a server for development. */
const heavy = 100;
const heavyWords = `Each page is loaded in more than ${heavy} files, as a server for development sends them. A version that was built answers several times faster. Build it with source maps and without making it smaller, such as with vite build --sourcemap --minify false, serve it with the same data behind it, and name its address with --url. Only when the data stands in the source itself, this server is needed.`;
/** Why it takes so long, when the server is the reason. */
export const heavyText = ({ files, facts }: Pick<Gathered, "files" | "facts">): string[] =>
  files > heavy && !facts.isInSource ? [heavyWords] : [];

/** An application that runs, with a browser beside it. Both are closed when the work is done. */
export async function running<Result>(
  root: string,
  url: string | undefined,
  project: ProjectFile,
  work: (browser: Awaited<ReturnType<typeof openBrowser>>, at: Running) => Promise<Result>,
  pages?: number,
): Promise<Result> {
  const browser = await openBrowser(root, pages);
  // A signal closes the browser and not the command. Every page after that would count as one that is not there.
  const closed = new Promise<never>((_, reject) => {
    browser.on("disconnected", () =>
      reject(
        new NotLooked(
          "The browser was closed before every page was looked at. Nothing is reported, and what was known before is kept.",
        ),
      ),
    );
  });
  // Until the application runs, nothing waits for this. Node ends the command for a rejection that nothing waits for.
  closed.catch(() => undefined);
  let at: Running | undefined;
  try {
    at = await runningOf(root, url, project);
    return await Promise.race([work(browser, at), closed]);
  } finally {
    at?.stop();
    await browser.close();
  }
}

/** Opens a page again and presses what led to a state of it. */
export async function reopen(
  enter: Explored["enter"],
  { address, chain }: Pick<Place, "address" | "chain">,
  device: Device,
): Promise<Opened> {
  const opened = await enter(address, device);
  try {
    await opened.atOnce();
    for (const one of chain) if (!(await pressAgain(opened, one))) throw new Gone(one);
    return opened;
  } catch (error) {
    await opened.close();
    throw error;
  }
}

const keptIn = (page: Page) =>
  page.evaluate(() =>
    [localStorage, sessionStorage].flatMap((one) =>
      Object.entries(one).map(([name, value]) => [name, String(value)] as const),
    ),
  );

/** Listens for what a page sends and keeps. */
export async function listening({ page, listen }: Opened) {
  const sends: string[] = [];
  listen((said) => {
    if (!sends.includes(said)) sends.push(said);
  });
  let before = new Map(await keptIn(page));
  const keeps = async () =>
    (await keptIn(page))
      .filter(([name, value]) => before.get(name) !== value)
      .map(([name]) => name)
      .sort();
  return {
    sends,
    keeps,
    /** What was sent and kept until now. After this it begins anew. */
    until: async () => {
      const now = { sends: sends.splice(0), keeps: await keeps() };
      before = new Map(await keptIn(page));
      return now;
    },
  };
}

const textsOn = (page: Page) =>
  page.evaluate(() => {
    const parts: string[] = [];
    for (const one of document.querySelectorAll<HTMLElement>("body *"))
      if (one.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
        for (const node of one.childNodes)
          if (node.nodeType === Node.TEXT_NODE && node.nodeValue?.trim())
            parts.push(node.nodeValue);
    return parts;
  });
const wordsOn = async (page: Page) => (await textsOn(page)).join(" ").replace(/\s+/g, " ");

/** Where a page is, and every word on it. */
const stateOf = async (page: Page) => ({ url: page.url(), words: await wordsOn(page) });
type StateOf = Awaited<ReturnType<typeof stateOf>>;
/** A clock goes on by itself, so numbers do not count. */
const isSame = (one: StateOf, other: StateOf) =>
  one.url === other.url && one.words.replace(/\d+/g, "0") === other.words.replace(/\d+/g, "0");

/** What can be read in a form, and beside it. The words of a choice are on the page only when they stand beside it. */
async function wordsAround(page: Page, form: ElementHandle | null) {
  const { words, wordsAt } = await page.evaluate(readPage, true);
  const placeOf = (one: Element) => {
    if (!one.isConnected) return undefined;
    const steps: number[] = [];
    let up = one.closest("[role=dialog], dialog") ?? one;
    for (; up !== document.body && up.parentElement; up = up.parentElement)
      steps.unshift([...up.parentElement.children].indexOf(up));
    return steps.map((it) => `/${it}`).join("");
  };
  // When the server has given another page, nothing of the form is there any more.
  const at = await (form as ElementHandle<Element> | null)
    ?.evaluate(placeOf)
    .catch(() => undefined);
  const isOwn = (index: number) => at !== undefined && `${wordsAt[index]}/`.startsWith(`${at}/`);
  return {
    own: words.filter((_, index) => isOwn(index)),
    beside: words.filter((_, index) => !isOwn(index)),
  };
}

/**
 * Lets a button do nothing from now on, as one that has lost its work. It still takes the focus, so what a field
 * does when somebody leaves it happens as before.
 */
const deaden = (page: Page, path: string) =>
  page.evaluate((path) => {
    const button = document.querySelector(path);
    const stop = (event: Event) => {
      if (event.type !== "submit" && !(button && event.composedPath().includes(button))) return;
      event.stopImmediatePropagation();
      if (event.type === "click" || event.type === "submit") event.preventDefault();
    };
    for (const one of [
      "pointerdown",
      "mousedown",
      "pointerup",
      "mouseup",
      "keydown",
      "click",
      "submit",
    ])
      window.addEventListener(one, stop, true);
  }, path);

export interface SubmitWishes {
  /** The forms of the interface before that were sent. */
  sent: Sent[];
  shapeOf: (address: string) => string;
  /** The button is pressed and does nothing, to see whether that would be noticed. */
  isDead?: boolean;
}

const knownIn = (sent: Sent[]): KnownForm[] =>
  sent.map(({ button, labels }) => ({ button, labels }));

/** Whether a title names a record. Some languages have no spaces between words. */
function hasName(title: string, name: string): boolean {
  const [all, one] = [plain(title), plain(name)];
  return /\p{Script=Han}|\p{Script=Hiragana}|\p{Script=Katakana}/u.test(one)
    ? one.length > 1 && all.includes(one)
    : one !== "" && ` ${all} `.includes(` ${one} `);
}

/** What was put into the same form before. It is the one with the same button and the most fields that have a label of this one. */
function likeIn(sent: Sent[], button: string, labels: string[]): Sent | undefined {
  const same = (one: Sent) => one.labels.filter((it) => labels.includes(it)).length;
  const [best] = sent
    .filter((one) => one.button === button && same(one) * 2 > one.labels.length)
    .sort((one, other) => same(other) - same(one));
  return best;
}

/** Whether something was not there yet, and not refused. */
export const isLate = (why: string | undefined) =>
  why !== undefined && /timeout|was not there any more/i.test(why);

/** Whether a pointer gets to no part of something, wherever the page is scrolled. */
const isOutOfReach = async (place: Locator) => {
  const timeout = 1000;
  await place.scrollIntoViewIfNeeded({ timeout }).catch(() => undefined);
  const isHidden = (one: Element) => {
    const { left, top, width, height } = one.getBoundingClientRect();
    const parts = [0.5, 0.1, 0.9];
    return !parts.some((x) =>
      parts.some((y) =>
        one.contains(document.elementFromPoint(left + width * x, top + height * y)),
      ),
    );
  };
  return place.evaluate(isHidden, undefined, { timeout }).catch(() => false);
};

/**
 * The fields without which the button of a form cannot be pressed. Each is emptied and gets its words back. An
 * interface that says it by the button alone asks for them as much as one that marks them.
 */
async function neededIn(
  page: Page,
  at: number,
  known: KnownForm[],
  isReady: () => Promise<boolean>,
): Promise<string[]> {
  const needed: string[] = [];
  const { fields } = await page.evaluate(takeCensus, known);
  const texts = fields.filter(
    (one) =>
      one.form === at &&
      !one.required &&
      ["text", "email", "tel", "url", "password", "number"].includes(one.kind),
  );
  for (const one of texts.slice(0, 20)) {
    const place = page.locator(one.path);
    const stood = await place.inputValue({ timeout: 500 }).catch(() => "");
    if (!stood || !(await place.isEditable().catch(() => false))) continue;
    await place.fill("");
    await settled(page);
    if (!(await isReady())) needed.push(one.label);
    await place.fill(stood);
    await settled(page);
  }
  return needed;
}

/** Fills a form in and sends it, and says what came of it. Nothing leaves for a server. */
export async function trySubmit(
  enter: Explored["enter"],
  place: Pick<Place, "address" | "chain" | "shape" | "width">,
  at: number,
  { sent, shapeOf, isDead = false }: SubmitWishes,
): Promise<Submit | undefined> {
  const known = knownIn(sent);
  const device = place.width === phone.width ? phone : desktop;
  const formOn = async (page: Page) => {
    const census = await page.evaluate(takeCensus, known);
    const form = census.forms[at];
    return (
      form && {
        form,
        labels: census.fields.filter((one) => one.form === at).map((one) => one.label),
      }
    );
  };
  const isOff = "stays switched off";
  /** It was so before anything was filled in. After that a list of choices can lie over it for a while. */
  let isUnreachable = false;
  /** Its button can say how many are ticked, and then it has another name when it is pressed. */
  let pressed = "";
  const press = async (page: Page) => {
    const now = await formOn(page);
    if (!now?.form.submit) return "its button was not there any more";
    pressed = now.form.submit.name;
    const place = page.locator(now.form.submit.path);
    if (await place.isDisabled()) return `"${now.form.submit.name}" ${isOff}`;
    if (isDead) await deaden(page, now.form.submit.path);
    await pressAt(place, 4000);
    return undefined;
  };

  /** Its fields in which nothing stands. What is chosen in a list of its own cannot be read here. */
  const emptyOn = async (page: Page) => {
    const { fields } = await page.evaluate(takeCensus, known);
    const all = fields.filter((one) => one.form === at);
    // Of two with one label nobody could say which one is meant.
    const own = all.filter(
      ({ label, kind }) =>
        !["yes-no", "choices", "file"].includes(kind) &&
        all.filter((one) => one.label === label).length === 1,
    );
    return page.evaluate(
      (all) =>
        all
          .filter(({ path }) => {
            const place = document.querySelector(path);
            return place?.matches("input:not([type=radio]), select, textarea")
              ? (place as HTMLInputElement).value === ""
              : false;
          })
          .map(({ label }) => label),
      own.map(({ label, path }) => ({ label, path })),
    );
  };

  const asks: string[] = [];
  let whenEmpty: Submit["empty"];
  /** The button cannot be pressed as long as something is missing, and nothing is said about it. */
  let isOffAtFirst = false;
  let isSilent = false;
  let tried: Tried = { ticks: [], ticked: [], moved: [], failed: {}, isSilent: false };
  const between = async (page: Page) => {
    const form = (await formOn(page))?.form;
    return { form: form?.path ?? "body", submit: form?.submit?.path ?? "body" };
  };
  /**
   * Fills everything in but the lists in which something can be ticked, and presses the button. A form that wants
   * something ticked says so now, when it says it at all, and then something is ticked in one list after the other.
   */
  const trialOf = async (
    page: Page,
    heard: Awaited<ReturnType<typeof listening>>,
    press: () => Promise<string | undefined>,
    isSaid: () => Promise<boolean>,
  ) => {
    const first = (await formOn(page))?.form.submit;
    const button = first && (await page.$(first.path));
    /** What is ticked can bring a button of its own, such as one that does something to all that is ticked. */
    const isOwn = async () => {
      const { name, path } = (await formOn(page))?.form.submit ?? {};
      const isSame = (one: Element | null, own: Element | null) => one === own;
      return (
        name !== undefined &&
        path !== undefined &&
        (plain(name) === plain(first?.name ?? "") ||
          (await page.locator(path).evaluate(isSame, button ?? null)))
      );
    };
    const send = async (): Promise<Answer> => {
      await heard.until();
      const url = page.url();
      const title = (await formOn(page))?.form.title ?? "";
      if (!(await isOwn()) || (await press())) return "off";
      const now = await formOn(page);
      const isOut =
        heard.sends.length > 0 ||
        page.url() !== url ||
        // Where a dialog has closed, another form of the page can stand at its place.
        plain(now?.form.title ?? "") !== plain(title) ||
        (await heard.keeps()).length > 0;
      if (isOut) return "out";
      const isMarked = Object.keys(await complaintsOf(page)).length > 0;
      return isMarked || (await isSaid()) ? "refused" : "silent";
    };
    await fillIn(page, at, { known, isBare: true });
    let answer = await send();
    for (let tries = 0; tries < 2 && answer === "refused"; tries++) {
      const complaints = await complaintsOf(page);
      const more = await fillIn(page, at, { known, complaints, isBare: true });
      if (more.typed.length === 0) break;
      answer = await send();
    }
    return triedIn(page, () => listsOf(page, at, known), answer, {
      send,
      between: () => between(page),
    });
  };
  // Empty first: then it says what it asks for.
  if (!isDead) {
    const empty = await reopen(enter, place, device);
    const { page, close } = empty;
    try {
      const heard = await listening(empty);
      const { sends } = heard;
      const { url, words } = await stateOf(page);
      const census = await page.evaluate(takeCensus, known);
      const [name] = census.fields.filter((one) => one.form === at && one.kind === "text");
      // What is there already can be saved as it is, and then nothing has to happen.
      const isNew =
        name && !(await page.locator(name.path).evaluate((one) => (one as HTMLInputElement).value));
      let labels = await emptyOn(page);
      // What goes out while it is filled in has nothing to do with the button.
      let isKnown = sends.length === 0;
      let isSent = false;
      let bare = (await listsOf(page, at, known)).filter(isBare);
      /** The words that have come with a press on the button. They can still stand there after the next one. */
      const said = new Set<string>();
      const wordsNow = async () => (await textsOn(page)).map((one) => plain(one)).filter(Boolean);
      const pressHere = async () => {
        const stood = new Set(await wordsNow());
        const why = await press(page);
        for (const one of await wordsNow()) if (!stood.has(one)) said.add(one);
        return why;
      };
      const isSaid = async () => (await wordsNow()).some((one) => said.has(one));
      const why = await pressHere();
      if (!why) {
        let complaints = await complaintsOf(page);
        isSilent =
          Boolean(isNew) &&
          Object.keys(complaints).length === 0 &&
          sends.length === 0 &&
          isSame(await stateOf(page), { url, words });
        // Some forms name one thing after the other, each when the one before it is there.
        for (let more = 0; more < 4; more++) {
          const fresh = Object.keys(complaints).filter((one) => !asks.includes(one));
          asks.push(...fresh);
          if (fresh.length === 0 || sends.length > 0 || page.url() !== url) break;
          await fillIn(page, at, { known, complaints });
          labels = await emptyOn(page);
          bare = (await listsOf(page, at, known)).filter(isBare);
          isKnown &&= sends.length === 0;
          if (await pressHere()) {
            isKnown = false;
            break;
          }
          complaints = await complaintsOf(page);
        }
        isSent = sends.length > 0 || page.url() !== url || (await formOn(page))?.form === undefined;
        // As long as it names a field, that one holds it, and nobody knows of the others.
        if (isKnown && (isSent || Object.keys(complaints).length === 0))
          whenEmpty = { labels, isSent };
      }
      isOffAtFirst = why?.endsWith(isOff) ?? false;
      if (isSent) tried.ticks = bare.map((one) => ({ of: one.name, isNeeded: false }));
      else if (bare.length > 0 && (!why || isOffAtFirst))
        tried = await trialOf(page, heard, pressHere, isSaid).catch(() => tried);
      isSilent ||= tried.isSilent;
    } catch {
      // It is tried again with something in it.
      const now = await formOn(page).catch(() => undefined);
      const button = now?.form.submit?.path;
      isUnreachable = button !== undefined && (await isOutOfReach(page.locator(button)));
    } finally {
      await close();
    }
  }

  const opened = await reopen(enter, place, device);
  const { page } = opened;
  const found = await formOn(page);
  if (!found || (!found.form.submit && found.labels.length === 0)) {
    await opened.close();
    return undefined;
  }
  const { form, labels } = found;
  const submit: Submit = {
    title: form.title,
    address: place.address,
    shape: place.shape,
    width: device.width,
    chain: place.chain,
    button: form.submit?.name ?? "",
    labels,
    asks: asks.filter((one) => labels.includes(one)),
    ...(whenEmpty && { empty: whenEmpty }),
    steps: [],
    said: [],
  };
  try {
    const heard = await listening(opened);
    const typing: Effect["typing"] = { sends: [], keeps: [] };
    const place = await page.$(form.path);
    /** How everything stands before the button is pressed. Only what is different afterwards has come of it. */
    const standing = async () => {
      const { sends, keeps } = await heard.until();
      typing.sends = [...new Set([...typing.sends, ...sends])];
      typing.keeps = [...new Set([...typing.keeps, ...keeps])].sort();
      return { url: page.url(), text: await wordsOn(page), words: await wordsAround(page, place) };
    };
    const same = likeIn(sent, submit.button, labels);
    const like = same && valuesIn(same.steps);
    /** What was pressed or chosen in it, such as what was ticked. */
    const wanted = (same?.steps ?? []).flatMap((one) =>
      typeof one === "string" || "key" in one ? [] : "press" in one ? one.press : one.with,
    );
    const lists = () => listsOf(page, at, known);
    const atFirst = (await lists()).filter(isBare);
    const filled = await fillIn(page, at, { known, ...(like && { like }) });
    /** Ticks something in each list that is one of these and in which nothing is ticked yet. */
    const tickIf = async (is: (list: ListSeen) => boolean) => {
      for (const { name } of (await lists()).filter((one) => isBare(one) && is(one))) {
        const find = async () => (await lists()).find((one) => one.name === name);
        const list = await find();
        if (!list) continue;
        const did = await tickIn(page, list, wanted);
        if ("why" in did) {
          tried.failed[name] = did.why;
          continue;
        }
        filled.steps.push(...did.steps);
        if (!tried.moved.includes(name)) continue;
        const { form, submit } = await between(page);
        const { path } = (await find()) ?? list;
        filled.steps.push(...(await move(page, { form, list: path, wasOff: did.wasOff }, submit)));
      }
    };
    await tickIf(({ name }) => tried.ticked.includes(name));
    if (!submit.button) {
      // Some forms only show their button when there is something to save. A list that is filtered shows none.
      submit.button = (await formOn(page))?.form.submit?.name ?? "";
      if (!submit.button) return undefined;
    }
    const isReady = async () => {
      const button = (await formOn(page))?.form.submit;
      return !button || !(await page.locator(button.path).isDisabled());
    };
    if (!(await isReady())) {
      const more = await goOn(page, at, isReady, { known, stood: filled.stood, wanted });
      filled.typed.push(...more.typed);
      filled.steps.push(...more.steps);
      filled.failed.push(...more.failed);
    }
    if (isOffAtFirst && (await isReady())) asks.push(...(await neededIn(page, at, known, isReady)));
    submit.asks = [...new Set(asks)].filter((one) => labels.includes(one));
    // A form is compared with the same one of before, so the same is ticked in both. What was taken into a list just
    // now is chosen already.
    const hadEntries = atFirst.filter((one) => one.entries.length > 0).map((one) => one.name);
    await tickIf(
      (one) => hadEntries.includes(one.name) && (like ? hasOneOf(one, wanted) : one.isApart),
    );
    let bare: string[] = [];
    let before = await standing();
    let why: string | undefined;
    let complaints: Record<string, string> = {};
    const send = async () => {
      bare = (await lists()).filter(isBare).map((one) => one.name);
      before = await standing();
      why = await press(page);
      complaints = await complaintsOf(page);
    };
    await send();
    const isOpen = async () =>
      heard.sends.length === 0 &&
      page.url() === before.url &&
      labels.some((one) => one in complaints) &&
      (await formOn(page)) !== undefined;
    for (let tries = 0; !why && tries < 2 && (await isOpen()); tries++) {
      const more = await fillIn(page, at, { known, complaints });
      filled.typed.push(...more.typed);
      filled.steps.push(...more.steps);
      await send();
    }
    // Everything that can be written is there, and a box or a choice can still be missing. Whoever presses the button
    // then is told nothing.
    const isStill = async () =>
      heard.sends.length === 0 &&
      Object.keys(complaints).length === 0 &&
      (await formOn(page)) !== undefined &&
      isSame(await stateOf(page), { url: before.url, words: before.text });
    if (!why && !isDead && (await isStill())) {
      const more = await goOn(
        page,
        at,
        async () => {
          await send();
          return why !== undefined || !(await isStill());
        },
        { known, stood: filled.stood, wanted },
      );
      isSilent = true;
      filled.typed.push(...more.typed);
      filled.steps.push(...more.steps);
    }
    // A button that never sends anything is none that waits for something.
    submit.silent = isSilent && heard.sends.length > 0;
    submit.steps = [...filled.steps, pressed || submit.button];
    const open = Object.entries(complaints).filter(([one]) => labels.includes(one));
    if (!why && open.length > 0 && heard.sends.length === 0 && page.url() === before.url)
      why = open.map(([label, words]) => `${label}: ${words || "it is not accepted"}`).join("; ");
    const isOut =
      heard.sends.length > 0 ||
      page.url() !== before.url ||
      (await formOn(page)) === undefined ||
      (await heard.keeps()).length > 0;
    const ticks = atFirst.map(({ name: of }): Tick => {
      const isNeeded =
        tried.ticks.find((one) => one.of === of)?.isNeeded ??
        (asks.includes(of) || (isOut && !why && bare.includes(of) ? false : undefined));
      return { of, ...(isNeeded !== undefined && { isNeeded }) };
    });
    if (ticks.length > 0) submit.ticks = ticks;
    const stopped =
      isOut || isDead ? undefined : await stoppedBy(page, form.path, await lists(), tried.failed);
    // Without what it asks for a form can have nothing to choose from.
    const kept = opened.held().filter((one) => one.startsWith("GET "));
    if (why?.endsWith(isOff) && kept.length > 0)
      why += `. ${list(kept)} ${kept.length > 1 ? "were" : "was"} kept from the server, so what ${kept.length > 1 ? "they bring" : "it brings"} is not there`;
    if (why?.includes(isOff) && stopped) why += `. And ${stopped}`;
    else if (!why && stopped) submit.stopped = stopped;
    if (why) {
      submit.why = filled.failed.length > 0 ? `${why} (${filled.failed.join("; ")})` : why;
      return submit;
    }
    const text = await wordsOn(page);
    const last = new Map(filled.typed.map((one) => [one.label, one.value]));
    const read = [...last].filter(
      ([, value]) => value.length > 3 && text.includes(value) && !before.text.includes(value),
    );
    submit.said = read.map(([, value]) => value);
    const now = await wordsAround(page, place);
    const old = new Set([...before.words.own, ...before.words.beside]);
    const fresh = [
      ...now.beside.filter((one) => !before.words.beside.includes(one)),
      ...now.own.filter((one) => !old.has(one)),
    ];
    // On another page everything is new, and the address says it already.
    const says =
      page.url() !== before.url
        ? []
        : [...new Set(fresh)]
            .filter((one) => /\p{L}{3}/u.test(one) && one.length < 120)
            .slice(0, 3);
    const { pathname, searchParams } = new URL(page.url());
    // What stands there can be a key that was just made, and a record is for everybody who has the project.
    const names = [...new Set(searchParams.keys())].map(encodeURIComponent).sort().join("&");
    const moves = page.url().split("#")[0] !== before.url.split("#")[0];
    submit.effect = {
      sends: [...heard.sends],
      typing,
      keeps: await heard.keeps(),
      goes: shapeOf(pathname),
      moves,
      ...(moves && { to: names ? `${pathname}?${names}` : pathname }),
      reads: read.map(([label]) => label),
      says,
    };
    return submit;
  } catch (error) {
    submit.why = (error as Error).message.split("\n")[0] ?? "";
    if (isUnreachable) {
      submit.why = "no pointer gets to it, because it is cut off, covered or outside of the window";
      submit.outOfReach = true;
    }
    return submit;
  } finally {
    await opened.close();
  }
}

/** Presses the heads of a list and writes down in which order the rows stand then. */
async function ordersOf(explored: Explored, place: Place, device: Device): Promise<Order[]> {
  const opened = await explored.enter(place.address, device);
  const { page } = opened;
  const orders: Order[] = [];
  try {
    await opened.atOnce();
    for (const { label, at } of place.census.sorts.slice(0, 10)) {
      const now = (await page.evaluate(takeCensus, [])).sorts.find((one) => one.label === label);
      if (!now) continue;
      await page.locator(now.path).click();
      await settled(page);
      const { rows } = await page.evaluate(takeCensus, []);
      orders.push({
        shape: place.shape,
        width: place.width,
        label,
        rows: rows.map((one) => one.to),
        values: Object.fromEntries(rows.map((one) => [one.to, one.cells[at] ?? ""])),
        groups: new Set(rows.map((one) => one.group)).size,
      });
    }
  } finally {
    await opened.close();
  }
  return orders;
}

/** Searches for the first record alone, and reads which states still have a count. */
async function noughtsOf(
  explored: Explored,
  place: Place,
  device: Device,
): Promise<Noughts | undefined> {
  const [first] = place.census.rows;
  const name = place.census.links.find((one) => one.to.split("?")[0] === first?.to)?.name;
  if (!name || !place.census.search) return undefined;
  const opened = await explored.enter(place.address, device);
  const { page } = opened;
  try {
    await opened.atOnce();
    await page.locator(place.census.search).fill(name);
    await settled(page);
    await page.waitForTimeout(250);
    const { counts } = await page.evaluate(takeCensus, []);
    const known = new Set(place.census.counts.map((one) => one.label));
    return {
      shape: place.shape,
      width: place.width,
      labels: counts
        .filter((one) => one.value === 0 && known.has(one.label))
        .map((one) => one.label),
      of: place.census.counts.length,
    };
  } finally {
    await opened.close();
  }
}

/** What stays as an earlier run has found it, because its pages are not looked at again. */
function keptOf({ gathered, shapes }: Earlier): Gathered {
  const again = new Set(shapes);
  const isKept = (address: string) =>
    !again.has(
      gathered.shapes[address] ?? gathered.shapes[address.split("?")[0] ?? "/"] ?? address,
    );
  const ofShape = <One extends { shape: string }>(all: One[]) =>
    all.filter((one) => !again.has(one.shape));
  const { known, facts } = gathered;
  const unpressed = gathered.unpressed.filter((one) => !again.has(one));
  return {
    ...gathered,
    places: ofShape(gathered.places),
    pages: gathered.pages.filter(isKept),
    reached: gathered.reached.filter((one) => isKept(one.on)),
    orders: ofShape(gathered.orders),
    noughts: ofShape(gathered.noughts),
    submits: ofShape(gathered.submits),
    untried: ofShape(gathered.untried),
    notLooked: gathered.notLooked.filter((one) =>
      one.on ? isKept(one.on) : !one.what.endsWith(notPressed) || unpressed.length > 0,
    ),
    unpressed,
    facts,
    known: {
      ...known,
      around: Object.fromEntries(Object.entries(known.around).filter(([, on]) => isKept(on))),
    },
  };
}

const byName = (one: Place, other: Place) =>
  one.name.localeCompare(other.name) || other.width - one.width;

/** A page or a state with choices on it, as far as it is needed to come back to it. */
type Choosable = Pick<
  Stop,
  "order" | "name" | "address" | "isObject" | "device" | "steps" | "chain"
>;

/**
 * Decides which page goes through which choice. Many pages have the same one, and once is enough. Pages are looked at
 * side by side, so whichever is ready first is another one in every run, and the options of a filter lead to other
 * addresses on a page on which another filter is set already. So the pages take the choices in their own order. One
 * that a page could not go through is tried again by itself at the end, there and on the other pages that have it.
 */
class Choosing {
  private readonly words: KnownForm[];
  /** By which page each choice is gone through. */
  private readonly takenBy = new Map<string, number>();
  /** What a page has to go through, and how it was when it was read. */
  private readonly own = new Map<number, { census: Census; keys: Set<string> }>();
  /** The pages that have left a choice to an earlier one. */
  private readonly others = new Map<string, Choosable[]>();
  private failed: { place: Choosable; key: string; choice: Choice; why: string }[] = [];

  constructor(words: KnownForm[]) {
    this.words = words;
  }

  /** The names of a choice: that of all pages on which it is the same one, and that under which this page takes it. */
  private namesOf({ address, isObject }: Choosable, { key, button }: Choice) {
    // The filters of a list can stand in a form without a button, and "Person" on another page is another filter.
    const at = isObject ? address.replace(/[^/]*$/, ":one") : (address.split("?")[0] ?? "");
    const name = button ? key : `${at} ${key}`;
    // Where a filter is set already, the addresses of the other ones have it in them too. So each filter is set on
    // the page without any as well, whichever of the two comes first.
    const isSet = address.includes("?") && !button;
    return { name, own: isSet ? `${name}?` : name };
  }

  /** Whether this page or one before it goes through the choice. A later page has no say, so that every run is alike. */
  private isTaken(place: Choosable, choice: Choice): boolean {
    const { name, own } = this.namesOf(place, choice);
    return [name, own].some((one) => (this.takenBy.get(one) ?? place.order + 1) <= place.order);
  }

  /** Reads the choices of a page while others are read too. When the page has its turn, it takes those that are left. */
  async read(page: Page): Promise<(place: Choosable) => void> {
    const census = await page.evaluate(takeCensus, this.words);
    const all = await choicesOn(page, census);
    return (place) => {
      if (place.address === missing) return;
      const keys = new Set<string>();
      for (const one of all) {
        const { name, own } = this.namesOf(place, one);
        if (this.isTaken(place, one)) {
          if (!keys.has(one.key)) this.others.set(name, [...(this.others.get(name) ?? []), place]);
          continue;
        }
        this.takenBy.set(own, place.order);
        keys.add(one.key);
      }
      this.own.set(place.order, { census, keys });
    };
  }

  /** Goes through the choices that this page has taken, and through what comes with their options. */
  async goThrough(page: Page, place: Choosable, took: (option: Option) => void): Promise<Chosen[]> {
    const own = this.own.get(place.order);
    this.own.delete(place.order);
    if (!own) return [];
    const { failed, ...rest } = this.through(place, (one) => own.keys.has(one.key));
    const found = await choicesOf(page, this.words, settled, { first: own.census, took, ...rest });
    this.failed.push(...failed);
    return found;
  }

  private through(place: Choosable, isOwn: (choice: Choice) => boolean) {
    const come = new Set<string>();
    const failed: typeof this.failed = [];
    return {
      failed,
      isFirst: (one: Choice, hasCome: boolean) => {
        if (!hasCome) return isOwn(one);
        if (come.has(one.key) || this.isTaken(place, one)) return false;
        come.add(one.key);
        return true;
      },
      notDone: (choice: Choice, why: string) =>
        void failed.push({ place, key: this.namesOf(place, choice).name, choice, why }),
    };
  }

  /**
   * Goes once more through what was not gone through, each choice on a page of its own: an option of another one can
   * lead away from the page, and a machine with much to do can be too slow.
   */
  async again(enter: Explored["enter"]): Promise<{ place: Choosable; found: Chosen[] }[]> {
    const open = this.failed.sort(
      (one, other) =>
        one.place.order - other.place.order || (one.choice.key < other.choice.key ? -1 : 1),
    );
    this.failed = open.filter((one) => one.why === unnamed);
    const all: { place: Choosable; found: Chosen[] }[] = [];
    for (const { place: first, key, choice, why: before } of open) {
      if (before === unnamed) continue;
      let why = before;
      for (const place of [first, ...(this.others.get(key) ?? [])].slice(0, mostAlike)) {
        const { failed, ...rest } = this.through(place, (one) => one.key === choice.key);
        const found = await this.alone(enter, place, rest).catch(() => undefined);
        // It is not on this page now, or the page has not opened.
        if (!found) continue;
        all.push({ place, found });
        const own = failed.find((one) => one.choice.key === choice.key);
        this.failed.push(...failed.filter((one) => one !== own));
        why = own?.why ?? "";
        // Its own option leads away, and it would do so everywhere.
        if (!own || isAway(why)) break;
      }
      if (why) this.failed.push({ place: first, key, choice, why });
    }
    return all;
  }

  private async alone(
    enter: Explored["enter"],
    place: Choosable,
    { isFirst, notDone }: Pick<Parameters<typeof choicesOf>[3], "isFirst" | "notDone">,
  ): Promise<Chosen[] | undefined> {
    const { page, close } = await reopen(enter, place, place.device);
    try {
      let isThere = false;
      const found = await choicesOf(page, this.words, settled, {
        isFirst: (one, hasCome) => {
          const is = isFirst(one, hasCome);
          isThere ||= is && !hasCome;
          return is;
        },
        ...(notDone && { notDone }),
      });
      return isThere ? found : undefined;
    } finally {
      await close();
    }
  }

  /** The choices whose options were not all chosen in the end, on any page. */
  get untried(): (Omit<Untried, "shape"> & { address: string })[] {
    const isDone = (name: string) =>
      [name, `${name}?`].some((one) => {
        const by = this.takenBy.get(one);
        return (
          by !== undefined &&
          !this.failed.some(({ key, place }) => key === name && place.order === by)
        );
      });
    const all = new Map(
      this.failed
        .filter(({ key }) => !isDone(key))
        .map(({ place: { address }, key, choice: { key: _, ...one }, why }) => [
          key,
          { ...one, address, why },
        ]),
    );
    return [...all.values()];
  }
}

/** Opens everything of an application and writes down what is there. */
export async function gather(root: string, wishes: GatherWishes): Promise<Gathered> {
  const project = readProject(root);
  const work = wishes.work ?? new Work([]);
  const gathering = running(root, wishes.url, project, async (browser, at) => {
    const kept = wishes.earlier && keptOf(wishes.earlier);
    const isKept = new Set<Place>(kept?.places);
    const places: Place[] = [...(kept?.places ?? [])];
    const notLooked: Open[] = [];
    const sent = wishes.sent ?? [];
    const words = knownIn(sent);
    if (wishes.pictures) {
      if (!kept) rmSync(join(root, wishes.pictures), { recursive: true, force: true });
      mkdirSync(join(root, wishes.pictures), { recursive: true });
    }
    const shapes: Record<string, string> = { ...kept?.shapes, ...wishes.first };
    /** The pages to open before others: those of the interface before, and those that are looked at again. */
    const first = [
      ...new Set([...Object.keys(wishes.first ?? {}), ...(wishes.earlier?.gathered.pages ?? [])]),
    ].filter(
      (one) =>
        !wishes.earlier ||
        wishes.earlier.shapes.includes(shapes[one] ?? one) ||
        // One that the interface before had and this one has not can have come back.
        !wishes.earlier.gathered.pages.includes(one),
    );
    const start = new URL(at.url).pathname.replace(/\/$/, "");
    /** An address below the start of the application, which is not always the root of its server. */
    const below = (address: string) =>
      start && address.startsWith(`${start}/`)
        ? address.slice(start.length)
        : address === start
          ? "/"
          : address;
    wishes.work?.begin("pages");
    /** The addresses to which an option of a choice leads. */
    const chosenTo: Reached[] = [];
    /** Every option that was chosen on a page itself. */
    const taken: { order: number; address: string; chain: [Control] }[] = [];
    const choosing = new Choosing(words);
    /** What to press again because something of the interface before is not there, as far as it was looked at. */
    const lacking = (before: NonNullable<GatherWishes["forms"]>, shapeOf: Explored["shapeOf"]) => {
      // Which page was looked at first is not the same in every run, and only some of these are pressed.
      places.sort(byName);
      taken.sort((one, other) => one.order - other.order);
      const placesOf = (title: string) =>
        places.filter((one) => one.census.forms.some((it) => plain(it.title) === plain(title)));
      const missing = before.filter((one) => placesOf(one.title).length === 0);
      const short = before.flatMap(({ title, labels }) => {
        const own = placesOf(title);
        const isThere = (label: string) =>
          own.some(({ census: { fields, forms } }) =>
            fields.some(
              (one) =>
                plain(forms[one.form]?.title ?? "") === plain(title) &&
                isSameLabel(one.label, label),
            ),
          );
        return labels.every(isThere) ? [] : own.filter((one) => one.width === desktop.width);
      });
      // "Edit Rope" is there when "Rope" is chosen.
      const isAsked = (address: string, [{ name }]: [Control]) =>
        missing.some(
          ({ title, shapes }) =>
            hasName(title, name) && shapes.includes(shapeOf(address.split("?")[0] ?? "/")),
        );
      return {
        shapes: [...new Set(missing.flatMap((one) => one.shapes))],
        states: short,
        choices: [
          ...taken.filter((one) => isAsked(one.address, one.chain)),
          // An option can bring a button, and only that one the field.
          ...short
            .filter((one) => one.chain.at(-1)?.option)
            .map(({ address, chain }) => ({ address, chain, isNewOnly: true })),
        ],
      };
    };
    const controlOf = (option: Option): Control => ({
      ref: -1,
      path: option.path,
      name: option.name,
      key: `${option.of} ${option.name}`,
      group: option.of,
      around: false,
      inRow: false,
      kind: "button",
      option,
    });
    /** Writes down what the options of a page have brought. */
    const keepChosen = (
      { name, address, device, steps, chain }: Omit<Choosable, "order">,
      found: Chosen[],
    ) => {
      for (const { options, census, url } of found) {
        const { pathname, search } = new URL(url);
        const to = below(pathname + search);
        if (to !== below(address)) chosenTo.push({ to, on: address });
        places.push({
          name: [name, ...options.map((one) => `"${one.of}" is "${one.name}"`)].join(", "),
          address,
          shape: "",
          width: device.width,
          kind: "words",
          steps: [...steps, ...options.map((one) => `${one.of}: ${one.name}`)],
          chain: [...chain, ...options.map(controlOf)],
          census: {
            ...census,
            links: census.links.map((one) => ({ ...one, to: below(one.to) })),
            rows: [],
            can: [],
            counts: [],
            values: [],
          },
          names: { headings: [], links: [], fields: [], buttons: [], texts: [] },
          words: [],
          drawn: [],
        });
      }
    };
    let files = 0;
    const explored = await explore({
      browser,
      url: at.url,
      routes: routesOf(root, wishes.source, wishes.style),
      first,
      ...(kept && { known: { ...kept.known, around: Object.keys(kept.known.around) } }),
      trace: wishes.trace,
      answers: wishes.answers,
      ...(project.states && { states: project.states }),
      ...(project.skip && { skip: project.skip }),
      ...(project.signIn && { signIn: project.signIn }),
      ...(project.reads && { reads: project.reads }),
      ...(project.writes && { writes: project.writes }),
      ...(wishes.most && { most: wishes.most }),
      tell: work.telling("Pages and states"),
      ...(wishes.forms && { again: (shapeOf) => lacking(wishes.forms ?? [], shapeOf) }),
      note: (words, on) => notLooked.push({ what: "a state of project.json", why: words, on }),
      // A phone has the same choices as the large window.
      ...(!wishes.few && {
        read: async ({ page }: Opened, device: Device) =>
          device.phone ? () => undefined : choosing.read(page),
      }),
      look: async (stop) => {
        const { name, address, isObject, device, opened, kind, steps, chain } = stop;
        if (address === missing) return;
        const { page } = opened;
        if (kind === "page") {
          const many = await page.evaluate(() => performance.getEntriesByType("resource").length);
          if (files <= heavy && many > heavy && !kept) console.error(`  ${heavyWords}`);
          files = Math.max(files, many);
        }
        const census = await page.evaluate(takeCensus, words);
        for (const one of [...census.links, ...census.rows]) one.to = below(one.to);
        census.can = canOn(census.can, isObject);
        const names = await page.evaluate(countPage);
        const recipe =
          kind === "page" && wishes.recipes
            ? (project.kinds?.[address] ?? (await ask(page, "kind", wishes.recipes)))
            : undefined;
        const read = kind === "page" ? await page.evaluate(readPage, false) : { words: [] };
        places.push({
          name,
          address,
          shape: "",
          width: device.width,
          kind,
          ...(recipe && { recipe }),
          steps,
          chain,
          census,
          names,
          words: read.words,
          drawn: await page.evaluate(drawnWith, wishes.prefixes ?? []),
        });
        if (wishes.pictures && kind === "page")
          await page.screenshot({
            path: join(root, wishes.pictures, `${pictureOf(address)}-${device.width}.jpg`),
            type: "jpeg",
            quality: 70,
          });
        if (wishes.few || device.phone) return;
        const found = await choosing.goThrough(page, stop, (option) => {
          if (kind === "page")
            taken.push({ order: stop.order, address, chain: [controlOf(option)] });
        });
        keepChosen(stop, found);
      },
    });
    for (const { place, found } of await choosing.again(explored.enter)) keepChosen(place, found);
    // Which addresses belong to one page is known when all of them were seen.
    const shapeOf = (address: string) => {
      const path = below(address.split("?")[0] || "/");
      return shapes[address] ?? shapes[path] ?? explored.shapeOf(path);
    };
    for (const one of places) one.shape = shapeOf(one.address);
    for (const one of explored.pages) shapes[one] = shapeOf(one);
    places.sort(byName);
    wishes.opened?.(places.filter((one) => one.kind === "page" && one.width === desktop.width));
    const known: Gathered["known"] = {
      tried: [...new Set([...(kept?.known.tried ?? []), ...explored.tried])],
      linked: explored.linked,
      around: { ...kept?.known.around, ...explored.around },
      learned: kept?.known.learned ?? nothingLearned(),
    };
    const gathered: Gathered = {
      places,
      pages: [...new Set([...(kept?.pages ?? []), ...explored.pages])].sort(),
      reached: [...(kept?.reached ?? []), ...explored.reached, ...chosenTo],
      shapes,
      orders: [...(kept?.orders ?? [])],
      noughts: [...(kept?.noughts ?? [])],
      submits: [...(kept?.submits ?? [])],
      untried: [
        ...(kept?.untried ?? []),
        ...choosing.untried.map(({ address, ...one }) => ({
          ...one,
          shape: shapeOf(address),
        })),
      ],
      facts: nothing,
      asked: { lists: [], modules: [] },
      notLooked: [
        ...(kept?.notLooked ?? []),
        ...explored.notLooked.map((one) => ({
          ...one,
          ...(one.part && one.on && { shape: shapeOf(one.on) }),
        })),
        ...notLooked,
      ],
      unpressed: [
        ...new Set([...(kept?.unpressed ?? []), ...Object.keys(explored.unpressed).map(shapeOf)]),
      ],
      held: explored.held(),
      how: at.how,
      files,
      known,
    };
    const finish = (): Gathered => ({
      ...gathered,
      held: kept ? together([kept.held, explored.held()]) : explored.held(),
    });
    const deviceOf = (one: Place) => (one.width === phone.width ? phone : desktop);
    const fail = (what: string, error: unknown, { address, shape }: Place, part: string) =>
      gathered.notLooked.push({
        what,
        why: (error as Error).message.split("\n")[0] ?? "",
        on: address,
        part,
        shape,
      });
    const fresh = places.filter((one) => !isKept.has(one));

    // One list of each page is enough, and the one without a filter shows everything.
    const lists = fresh.filter(
      (one) => one.kind === "page" && one.census.rows.length > 2 && !one.address.includes("?"),
    );
    const isFirst = (one: Place, at: number, all: Place[]) =>
      all.findIndex((it) => it.shape === one.shape && it.width === one.width) === at;
    await inTurn(lists.filter(isFirst), workers, async (one) => {
      try {
        if (one.census.sorts.length > 0)
          gathered.orders.push(...(await ordersOf(explored, one, deviceOf(one))));
        const noughts = await noughtsOf(explored, one, deviceOf(one));
        if (noughts) gathered.noughts.push(noughts);
      } catch (error) {
        const part = `the order of the list${one.width === phone.width ? " on a phone" : ""}`;
        fail(`the order of ${one.name}`, error, one, part);
      }
    });
    gathered.orders.sort(
      (one, other) =>
        one.shape.localeCompare(other.shape) ||
        other.width - one.width ||
        one.label.localeCompare(other.label),
    );
    if (wishes.few) return finish();

    wishes.work?.begin("forms");
    const seen = new Set<string>();
    // On a phone only those that were not found in the large window.
    const forms = [...fresh]
      .sort((one, other) => other.width - one.width)
      .flatMap((one) => one.census.forms.map((form, at) => ({ one, form, at })))
      .filter(({ one, form, at }) => {
        const key = `${one.shape} ${form.title} ${form.submit?.name}`;
        const hasFields = one.census.fields.some((it) => it.form === at);
        if ((!form.submit && !hasFields) || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    /** On a machine with much to do something can come too late. Alone it has all the time that it needs. */
    const again: typeof forms = [];
    const keep = (submit: Submit) => {
      if (submit.effect?.to) submit.effect.to = below(submit.effect.to);
      gathered.submits.push(submit);
    };
    const isDone = work.countdown("Forms", forms.length);
    await inTurn(forms, workers, async (it) => {
      const submit = await trySubmit(explored.enter, it.one, it.at, { sent, shapeOf }).catch(
        () => "late" as const,
      );
      if (submit === "late" || isLate(submit?.why)) again.push(it);
      else if (submit) keep(submit);
      isDone();
    });
    for (const { one, form, at } of again) {
      const sendOn = (address: string) =>
        trySubmit(explored.enter, { ...one, address }, at, { sent, shapeOf });
      /** What leads to the form can be gone from its page, and still be there with something else in the address. */
      const sendElsewhere = async () => {
        const alike = gathered.places.filter(
          (it) =>
            it.kind === "page" &&
            it.shape === one.shape &&
            it.width === one.width &&
            it.address !== one.address,
        );
        for (const { address } of alike.slice(0, mostAlike)) {
          const submit = await sendOn(address).catch(() => undefined);
          if (submit?.title !== form.title) continue;
          if (!form.submit || submit.button === form.submit.name) return submit;
        }
        return undefined;
      };
      try {
        const submit = await sendOn(one.address).catch(async (error) => {
          const other = error instanceof Gone ? await sendElsewhere() : undefined;
          if (other) return other;
          throw error;
        });
        if (submit) keep(submit);
      } catch (error) {
        const part = `what "${form.title}" sends`;
        fail(part, error, one, part);
      }
    }
    // Which one was ready first is not the same in every run.
    const placeOf = (one: Submit) => [one.shape, one.address, one.title, one.button].join(" ");
    gathered.submits.sort((one, other) => placeOf(one).localeCompare(placeOf(other)));

    wishes.work?.begin("data");
    const withData = (all: string[]) =>
      all
        .filter((one) => !one.includes("?"))
        .map((address) => ({ address, shape: shapeOf(address) }));
    const { facts, learned, asked } = await factsOf({
      root,
      browser,
      style: wishes.style,
      pages: withData(explored.pages),
      devices,
      enter: explored.enter,
      guard: explored.guard,
      url: at.url,
      workers: loads,
      shown: wishes.shown,
      telling: work.telling,
      trace: wishes.trace,
      ...(kept && {
        earlier: { facts: kept.facts, learned: known.learned, pages: withData(kept.pages) },
      }),
    });
    gathered.facts = facts;
    gathered.asked = { ...asked, ...(wishes.answers?.isKeeping && { first: wishes.answers.all }) };
    known.learned = learned;
    return finish();
  });
  return gathering.finally(() => {
    if (!wishes.work) work.end();
  });
}

/** An address as the name of a picture. */
export const pictureOf = (address: string) =>
  address.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "start";
