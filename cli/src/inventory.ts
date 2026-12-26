import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { sources, withoutComments } from "./files.ts";
import { countPage, faultsOfPage, type PageCount } from "./page.ts";

export type { PageCount } from "./page.ts";

const kinds = ["links", "fields", "buttons", "headings"] as const;

export interface Inventory {
  /** At 1440 pixels, by the name of the page. */
  pages: Record<string, PageCount>;
  /** The same pages at 390 pixels. */
  phone: Record<string, PageCount>;
  /** Pages that could not be reached or not with every step, and why. They are counted as far as they came. */
  failed: string[];
  /** Steps whose name belongs to more than one thing. */
  questions: string[];
  /** Words that are cut off or lie on other words, at 1440, 1280, 768 and 390. */
  faults: string[];
  /** What the handlers of the source call, by name. */
  handlers: string[];
  /** What is called anywhere in the source. A handler can stand above the button that it belongs to. */
  called: string[];
}

/** The name of something to press, the second or third of that name, a field to fill in, or a key. */
export type Step =
  string | { press: string; number: number } | { fill: string; with: string } | { key: string };

export interface PageToCount {
  name: string;
  url: string;
  /** What is done first, one after the other, such as pressing the button that opens a form. */
  press?: Step[];
  /** The only width at which this state exists, such as filters that lie behind a button on a phone. */
  only?: 1440 | 390;
}

type Found = {
  nth: (index: number) => Found;
  count: () => Promise<number>;
  click: () => Promise<void>;
  fill: (text: string) => Promise<void>;
};
type Page = {
  goto: (url: string, options: object) => Promise<unknown>;
  getByRole: (role: string, options: object) => Found;
  waitForTimeout: (time: number) => Promise<void>;
  setDefaultTimeout: (time: number) => void;
  evaluate: <Value>(work: () => Value) => Promise<Value>;
  screenshot: (options: object) => Promise<unknown>;
  keyboard: { press: (key: string) => Promise<void> };
  close: () => Promise<void>;
};
type Chromium = {
  launch: () => Promise<{
    newPage: (options: object) => Promise<Page>;
    close: () => Promise<void>;
  }>;
};

async function browserOf(root: string): Promise<Chromium> {
  for (const name of ["playwright", "@playwright/test", "playwright-core"])
    try {
      const path = createRequire(join(root, "package.json")).resolve(name);
      const found = (await import(pathToFileURL(path).href)) as {
        chromium?: Chromium;
        default?: { chromium: Chromium };
      };
      const chromium = found.chromium ?? found.default?.chromium;
      if (chromium) return chromium;
    } catch {
      // The next name is tried.
    }
  throw new Error(
    "Pages are counted in a browser, and playwright is not installed in this project. Install it, or count only the source.",
  );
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
];
const filled = ["textbox", "searchbox", "combobox", "spinbutton"];

/** What has one of the roles and this name. It can come a moment later, after the step before. */
async function named(page: Page, roles: string[], name: string): Promise<Found[]> {
  for (let tries = 0; tries < 10; tries++) {
    for (const exact of [true, false]) {
      const all: Found[] = [];
      for (const role of roles) {
        const found = page.getByRole(role, { name, exact });
        const count = await found.count();
        for (let index = 0; index < count; index++) all.push(found.nth(index));
      }
      if (all.length > 0) return all;
    }
    await page.waitForTimeout(200);
  }
  return [];
}

/** Takes the step, and says so when the name was not enough to know which thing is meant. */
async function take(page: Page, step: Step): Promise<string | undefined> {
  let unsure: string | undefined;
  if (typeof step === "string" || "press" in step) {
    const [name, number] = typeof step === "string" ? [step, 1] : [step.press, step.number];
    const all = await named(page, pressed, name);
    const one = all[number - 1];
    if (!one) throw new Error(`nothing that can be pressed is named "${name}"`);
    if (typeof step === "string" && all.length > 1)
      unsure = `${all.length} things are named "${name}", and the first was pressed`;
    await one.click();
  } else if ("fill" in step) {
    const [one] = await named(page, filled, step.fill);
    if (!one) throw new Error(`no field is named "${step.fill}"`);
    await one.fill(step.with);
  } else await page.keyboard.press(step.key);
  await page.waitForTimeout(300);
  return unsure;
}

const widths = { 1440: 900, 1280: 720, 768: 1024, 390: 844 };
/** Things are counted and pictured at these two. At the others only the words are looked at. */
const isCounted = (width: number) => width === 1440 || width === 390;
/** The name of a page as the name of a file. */
const asFile = (name: string) => name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

/** Opens every page at both widths, takes the steps, and counts what is there. With a folder it also takes pictures, in light and in dark. */
export async function countPages(
  pages: PageToCount[],
  root: string,
  pictures?: string,
): Promise<Omit<Inventory, "handlers" | "called">> {
  const counted: Omit<Inventory, "handlers" | "called"> = {
    pages: {},
    phone: {},
    failed: [],
    questions: [],
    faults: [],
  };
  if (pages.length === 0) return counted;
  if (pictures) mkdirSync(pictures, { recursive: true });
  const jobs = pages.flatMap((page) =>
    ([1440, 1280, 768, 390] as const)
      .filter((width) => !page.only || page.only === width)
      .flatMap((width) =>
        (pictures && isCounted(width) ? ["light", "dark"] : ["light"]).map((mode) => ({
          page,
          width,
          mode,
        })),
      ),
  );
  // Every page has its place in the result before the first one is ready.
  for (const { name } of pages)
    for (const all of [counted.pages, counted.phone])
      all[name] = { links: [], fields: [], buttons: [], headings: [], texts: [] };
  const failed = new Map<number, string>();
  const faults = new Map<number, string[]>();
  const questions = new Map<number, string>();
  const browser = await (await browserOf(root)).launch();
  let next = 0;
  const work = async () => {
    for (let at = next++; at < jobs.length; at = next++) {
      const { page: wanted, width, mode } = jobs[at] as (typeof jobs)[number];
      const page = await browser.newPage({
        viewport: { width, height: widths[width] },
        colorScheme: mode,
        hasTouch: width < 1000,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(5000);
      try {
        await page.goto(wanted.url, { waitUntil: "networkidle", timeout: 30_000 });
        for (const step of wanted.press ?? []) {
          const unsure = await take(page, step);
          if (unsure && mode === "light" && isCounted(width))
            questions.set(at, `${wanted.name}, at ${width}: ${unsure}`);
        }
      } catch (error) {
        if (mode === "light")
          failed.set(at, `${wanted.name}, at ${width}: ${(error as Error).message.split("\n")[0]}`);
      }
      if (mode === "light") {
        if (isCounted(width))
          (width === 390 ? counted.phone : counted.pages)[wanted.name] =
            await page.evaluate(countPage);
        const found = await page.evaluate(faultsOfPage);
        faults.set(
          at,
          found.map((one) => `${wanted.name}, at ${width}: ${one}`),
        );
      }
      if (pictures && isCounted(width))
        await page.screenshot({
          path: join(pictures, `${asFile(wanted.name)}-${width}-${mode}.png`),
        });
      await page.close();
    }
  };
  try {
    await Promise.all(Array.from({ length: 4 }, work));
  } finally {
    await browser.close();
  }
  const inOrder = <Value>(found: Map<number, Value>) =>
    [...found].sort(([one], [other]) => one - other).map(([, words]) => words);
  counted.failed = inOrder(failed);
  counted.questions = inOrder(questions);
  counted.faults = inOrder(faults).flat();
  return counted;
}

/** The expression that begins at `from`: it ends before a comma, a semicolon or a bracket that it did not open. */
function expression(text: string, from: number): string {
  let depth = 0;
  for (let at = from; at < text.length; at++) {
    const letter = text[at] ?? "";
    if ("{([".includes(letter)) depth++;
    else if ("})]".includes(letter) && --depth < 0) return text.slice(from, at);
    else if (depth === 0 && ",;".includes(letter)) return text.slice(from, at);
  }
  return text.slice(from);
}

const language = new Set([
  "if",
  "for",
  "while",
  "switch",
  "return",
  "function",
  "async",
  "await",
  "typeof",
  "new",
  "catch",
  "event",
  "undefined",
  "null",
  "true",
  "false",
  "void",
]);

const call = /([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g;
/** What belongs to the language and the browser and does nothing for a person. */
const isPlain = (name: string) =>
  language.has(name) ||
  /^(event|e|window|document|console|Math|Number|String|Object|Array|Date|JSON)(\.|$)/.test(name) ||
  /\.(preventDefault|stopPropagation|focus|blur|getTime|indexOf|findIndex|includes|trim|toString|toFixed|slice|concat|toLowerCase|getBoundingClientRect|closest|contains|matches|scrollTo|scrollIntoView)$/.test(
    name,
  );

/** The names that handlers in the source call or are: `onClick={save}`, `onChoose: () => remove(id)`, `@click="open"`. */
export function countHandlers(root: string, folders: string[], without: string[] = []): string[] {
  const found = new Set<string>();
  for (const file of sources(root, folders, without)) {
    const text = withoutComments(file.text);
    for (const match of text.matchAll(/\bon[A-Z]\w*(?:=\{|\s*:\s*)|(?:@|v-on:|on:)[\w.-]+="/g)) {
      const start = (match.index ?? 0) + match[0].length;
      const body = (
        match[0].endsWith('"')
          ? text.slice(start, text.indexOf('"', start))
          : expression(text, start)
      ).trim();
      if (/^[A-Za-z_$][\w$.]*$/.test(body)) found.add(body);
      for (const called of body.matchAll(call)) found.add(called[1] ?? "");
    }
  }
  return [...found].filter((name) => name && !isPlain(name)).sort();
}

/** The names that the source calls anywhere, without those that it only declares. */
export function countCalls(root: string, folders: string[], without: string[] = []): string[] {
  const found = new Set<string>();
  for (const file of sources(root, folders, without)) {
    const text = withoutComments(file.text);
    for (const match of text.matchAll(call))
      if (!/\bfunction\s*$/.test(text.slice(Math.max(0, match.index - 12), match.index)))
        found.add(match[1] ?? "");
  }
  return [...found].filter((name) => name && !isPlain(name)).sort();
}

export interface Lost {
  kind: (typeof kinds)[number] | "texts" | "handlers";
  name: string;
  /** The pages on which it was and is not. None for a text or a handler. */
  on: string[];
  /** Other pages on which it is now. */
  now: string[];
  /** When it is on none: pages that have its words, such as a heading that names a group of fields now. */
  words: string[];
}

const address = (link: string) => link.split(" → ").at(-1) ?? link;
/** The words of a name, without its numbers and signs: "Late 2" and "late" are one name. */
const plain = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^\p{L}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
/** Whether it is the same thing: a link by its address, anything else by its name or the beginning of it. */
const isSame = (kind: Lost["kind"], one: string, other: string) => {
  if (kind === "links") return address(one) === address(other);
  const [a, b] = [plain(one), plain(other)];
  // A name of numbers and signs alone has no words to go by.
  if (!a || !b) return one === other;
  return a === b || a.startsWith(`${b} `) || b.startsWith(`${a} `);
};

/**
 * What was there before and is not there after. Five buttons "Remove" have to be five afterwards. Texts are
 * looked for on all pages, because they go where the new style has them.
 */
export function compare(before: Inventory, after: Inventory): Lost[] {
  const lost = new Map<string, Lost>();
  const add = (kind: Lost["kind"], name: string, on?: string) => {
    const key = `${kind} ${kind === "links" ? address(name) : plain(name) || name}`;
    const known = lost.get(key) ?? { kind, name, on: [], now: [], words: [] };
    if (on && !known.on.includes(on)) known.on.push(on);
    lost.set(key, known);
  };
  /** Exact names find each other first, so that "Remove" is not taken for "Remove all". */
  const missing = (kind: Lost["kind"], old: string[], now: string[]) => {
    const rest = [...now];
    const take = (at: number) => at >= 0 && rest.splice(at, 1).length > 0;
    return old
      .filter((name) => !take(rest.indexOf(name)))
      .filter((name) => !take(rest.findIndex((one) => isSame(kind, name, one))));
  };
  for (const [old, now, at] of [
    [before.pages, after.pages, ""],
    [before.phone, after.phone, ", at 390"],
  ] as const)
    for (const [page, count] of Object.entries(old))
      for (const kind of kinds) {
        const there = now[page]?.[kind] ?? [];
        // An address needs one link, however many there were.
        const names =
          kind === "links"
            ? count.links.filter((name) => !there.some((one) => isSame(kind, name, one)))
            : missing(kind, count[kind], there);
        // What is missing at both widths is named once.
        for (const name of names)
          if (![...lost.values()].some((one) => one.name === name && one.on.includes(page)))
            add(kind, name, `${page}${at}`);
      }
  for (const one of lost.values())
    one.now = Object.entries(after.pages).flatMap(([page, count]) =>
      kinds.some(
        (kind) =>
          (kind === "links") === (one.kind === "links") &&
          count[kind].some((name) => isSame(one.kind, one.name, name)),
      )
        ? [page]
        : [],
    );
  const saidOn = (one: PageCount | undefined) =>
    one
      ? [
          ...one.texts,
          ...one.headings,
          ...one.buttons,
          ...one.fields,
          ...one.links.map((link) => link.split(" → ")[0] ?? ""),
        ]
          .map((line) => ` ${plain(line)} `)
          .join("\n")
      : "";
  /** Whole words, so that "late" is not found in "plate". */
  const holds = (lines: string, words: string) => lines.includes(` ${plain(words)} `);
  const said = new Map(
    Object.keys(after.pages).map((page) => [
      page,
      `${saidOn(after.pages[page])}\n${saidOn(after.phone[page])}`,
    ]),
  );
  for (const one of lost.values())
    if (one.now.length === 0 && one.kind !== "links" && plain(one.name))
      one.words = [...said].flatMap(([page, words]) => (holds(words, one.name) ? [page] : []));
  // A style can put two texts into one line, and one text into two.
  const all = [...said.values()].join("\n");
  const isSaid = (text: string) =>
    holds(all, text) || text.split(/[,;:·|–—]\s/).every((part) => !plain(part) || holds(all, part));
  const texts = Object.values(before.pages).flatMap((one) => one.texts);
  for (const text of new Set(texts))
    if (/\p{L}\P{L}+\p{L}/u.test(text) && !/\d/.test(text) && !isSaid(text)) add("texts", text);
  for (const name of before.handlers)
    if (!isPlain(name) && !after.handlers.includes(name) && !after.called?.includes(name))
      add("handlers", name);
  return [...lost.values()];
}
