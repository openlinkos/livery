import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { sources, withoutComments } from "./files.ts";

export interface PageCount {
  links: string[];
  fields: string[];
  buttons: string[];
  headings: string[];
  /** Labels and sentences of two words or more, without those that hold a number. */
  texts: string[];
}
const kinds = ["links", "fields", "buttons", "headings"] as const;

export interface Inventory {
  /** At 1440 pixels, by the name of the page. */
  pages: Record<string, PageCount>;
  /** The same pages at 390 pixels. */
  phone: Record<string, PageCount>;
  /** Pages that could not be reached or not with every step, and why. They are counted as far as they came. */
  failed: string[];
  /** What the handlers of the source call, by name. */
  handlers: string[];
}

/** The name of something to press, a field to fill in, or a key. */
export type Step = string | { fill: string; with: string } | { key: string };

export interface PageToCount {
  name: string;
  url: string;
  /** What is done first, one after the other, such as pressing the button that opens a form. */
  press?: Step[];
}

/** Runs in the page: what a person can follow, fill in, press and read there. */
function countPage(): PageCount {
  const shown = (one: Element) =>
    one.checkVisibility({ visibilityProperty: true, opacityProperty: false });
  const text = (one: Element | null | undefined) =>
    (one?.textContent ?? "").replace(/\s+/g, " ").trim();
  const name = (one: Element) => {
    const by = one.getAttribute("aria-labelledby");
    const labels = (one as HTMLInputElement).labels;
    return (
      one.getAttribute("aria-label")?.trim() ||
      (by
        ? by
            .split(" ")
            .map((id) => text(document.getElementById(id)))
            .join(" ")
            .trim()
        : "") ||
      (labels?.length ? text(labels[0]) : "") ||
      (one.matches("input, select, textarea") ? one.getAttribute("placeholder") : text(one)) ||
      one.getAttribute("title") ||
      text(one.querySelector("title")) ||
      one.querySelector("img[alt]")?.getAttribute("alt") ||
      one.getAttribute("name") ||
      "without a name"
    );
  };
  const all = (selector: string) => [...document.querySelectorAll(selector)].filter(shown);
  const field =
    "input:not([type=hidden], [type=submit], [type=button]), select, textarea, [role=combobox], [role=switch], [role=checkbox], [role=radio], [role=slider], [role=spinbutton], [contenteditable=true]";
  return {
    links: all("a[href]").map(
      (one) =>
        `${name(one)} → ${new URL((one as HTMLAnchorElement).href).pathname}${new URL((one as HTMLAnchorElement).href).search}`,
    ),
    fields: all(field).map(name),
    buttons: all(
      "button, [role=button], [role=tab], [role=menuitem], input[type=submit], input[type=button]",
    )
      .filter((one) => !one.matches(field))
      .map(name),
    headings: all("h1, h2, h3, h4, [role=heading]").map(text),
    texts: [
      ...new Set(
        all("body *:not(script, style)")
          .flatMap((one) => [...one.childNodes])
          .filter((node) => node.nodeType === Node.TEXT_NODE)
          .map((node) => (node.nodeValue ?? "").replace(/\s+/g, " ").trim())
          .filter((line) => /\p{L}\P{L}+\p{L}/u.test(line) && !/\d/.test(line)),
      ),
    ],
  };
}

type Found = {
  first: () => Found;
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
  "link",
];
const filled = ["textbox", "searchbox", "combobox", "spinbutton"];

/** The first thing with one of the roles and this name. It can come a moment later, after the step before. */
async function named(page: Page, roles: string[], name: string): Promise<Found | undefined> {
  for (let tries = 0; tries < 10; tries++) {
    for (const exact of [true, false])
      for (const role of roles) {
        const one = page.getByRole(role, { name, exact }).first();
        if (await one.count()) return one;
      }
    await page.waitForTimeout(200);
  }
  return undefined;
}

async function take(page: Page, step: Step) {
  if (typeof step === "string") {
    const one = await named(page, pressed, step);
    if (!one) throw new Error(`nothing that can be pressed is named "${step}"`);
    await one.click();
  } else if ("fill" in step) {
    const one = await named(page, filled, step.fill);
    if (!one) throw new Error(`no field is named "${step.fill}"`);
    await one.fill(step.with);
  } else await page.keyboard.press(step.key);
  await page.waitForTimeout(300);
}

const widths = { 1440: 900, 390: 844 };
/** The name of a page as the name of a file. */
const asFile = (name: string) => name.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");

/** Opens every page at both widths, takes the steps, and counts what is there. With a folder it also takes pictures, in light and in dark. */
export async function countPages(
  pages: PageToCount[],
  root: string,
  pictures?: string,
): Promise<Omit<Inventory, "handlers">> {
  const counted: Omit<Inventory, "handlers"> = { pages: {}, phone: {}, failed: [] };
  if (pages.length === 0) return counted;
  if (pictures) mkdirSync(pictures, { recursive: true });
  const jobs = pages.flatMap((page) =>
    ([1440, 390] as const).flatMap((width) =>
      (pictures ? ["light", "dark"] : ["light"]).map((mode) => ({ page, width, mode })),
    ),
  );
  // Every page has its place in the result before the first one is ready.
  for (const { name } of pages)
    for (const all of [counted.pages, counted.phone])
      all[name] = { links: [], fields: [], buttons: [], headings: [], texts: [] };
  const failed = new Map<number, string>();
  const browser = await (await browserOf(root)).launch();
  let next = 0;
  const work = async () => {
    for (let at = next++; at < jobs.length; at = next++) {
      const { page: wanted, width, mode } = jobs[at] as (typeof jobs)[number];
      const page = await browser.newPage({
        viewport: { width, height: widths[width] },
        colorScheme: mode,
        hasTouch: width === 390,
        reducedMotion: "reduce",
      });
      page.setDefaultTimeout(5000);
      try {
        await page.goto(wanted.url, { waitUntil: "networkidle", timeout: 30_000 });
        for (const step of wanted.press ?? []) await take(page, step);
      } catch (error) {
        if (mode === "light")
          failed.set(at, `${wanted.name}, at ${width}: ${(error as Error).message.split("\n")[0]}`);
      }
      if (mode === "light")
        (width === 390 ? counted.phone : counted.pages)[wanted.name] =
          await page.evaluate(countPage);
      if (pictures)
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
  counted.failed = [...failed].sort(([one], [other]) => one - other).map(([, words]) => words);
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
      for (const called of body.matchAll(/([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(/g))
        found.add(called[1] ?? "");
    }
  }
  return [...found]
    .filter(
      (name) =>
        name &&
        !language.has(name) &&
        !/^(event|e|window|document|console)\./.test(name) &&
        !/\.(preventDefault|stopPropagation|focus)$/.test(name),
    )
    .sort();
}

export interface Lost {
  where: string;
  kind: string;
  names: {
    name: string;
    /** Other pages on which the name is now, or on which a link leads to the same address. */
    now: string[];
  }[];
}

/** What was there before and is not there after. A name that was there twice has to be there twice. */
export function compare(before: Inventory, after: Inventory): Lost[] {
  const missing = (old: string[], now: string[]) => {
    const rest = [...now];
    return old.filter((one) => {
      const at = rest.indexOf(one);
      if (at >= 0) rest.splice(at, 1);
      return at < 0;
    });
  };
  const address = (link: string) => link.split(" → ").at(-1) ?? link;
  /** Where the name is after the change, as whatever it is there. */
  const nowOn = (name: string, kind: string) =>
    Object.entries(after.pages).flatMap(([page, count]) =>
      kinds.some((one) =>
        kind === "links" && one === "links"
          ? count.links.some((link) => address(link) === address(name))
          : count[one].includes(name),
      )
        ? [page]
        : [],
    );
  const pagesOf = (
    old: Record<string, PageCount>,
    now: Record<string, PageCount>,
    at = "",
    known = new Set<string>(),
  ) =>
    Object.entries(old).flatMap(([page, count]) =>
      kinds.map((kind) => ({
        where: `${page}${at}`,
        kind: kind as string,
        names: missing(count[kind], now[page]?.[kind] ?? [])
          .filter((name) => !known.has(`${page}, ${kind}, ${name}`))
          .map((name) => ({ name, now: nowOn(name, kind) })),
      })),
    );
  const wide = pagesOf(before.pages, after.pages);
  const known = new Set(
    wide.flatMap(({ where, kind, names }) => names.map(({ name }) => `${where}, ${kind}, ${name}`)),
  );
  const textsOf = (all: Record<string, PageCount>) => [
    ...new Set(Object.values(all).flatMap((one) => [...one.texts, ...one.headings])),
  ];
  // The case of letters can come from the style.
  const lower = (text: string) => text.toLowerCase();
  const said = new Set([...textsOf(after.pages), ...textsOf(after.phone)].map(lower));
  const nowhere = (names: string[]) => names.map((name) => ({ name, now: [] }));
  return [
    ...wide,
    // What is missing at both widths is named once.
    ...pagesOf(before.phone, after.phone, ", at 390", known),
    {
      where: "all pages",
      kind: "texts",
      names: nowhere(textsOf(before.pages).filter((text) => !said.has(lower(text)))),
    },
    {
      where: "source",
      kind: "handlers",
      names: nowhere(missing(before.handlers, after.handlers)),
    },
  ].filter((one) => one.names.length > 0);
}
