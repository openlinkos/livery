import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { sources, withoutComments } from "./files.ts";

export interface PageCount {
  links: string[];
  fields: string[];
  buttons: string[];
  headings: string[];
}

export interface Inventory {
  /** By the name of the page. */
  pages: Record<string, PageCount>;
  /** What the handlers of the source call, by name. */
  handlers: string[];
}

export interface PageToCount {
  name: string;
  url: string;
  /** The names of the buttons that are pressed first, one after the other, such as one that opens a form. */
  press?: string[];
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
      (one) => `${name(one)} → ${new URL((one as HTMLAnchorElement).href).pathname}`,
    ),
    fields: all(field).map(name),
    buttons: all(
      "button, [role=button], [role=tab], [role=menuitem], input[type=submit], input[type=button]",
    )
      .filter((one) => !one.matches(field))
      .map(name),
    headings: all("h1, h2, h3, h4, [role=heading]").map(text),
  };
}

type Chromium = {
  launch: () => Promise<{
    newPage: (options: object) => Promise<Page>;
    close: () => Promise<void>;
  }>;
};
type Page = {
  goto: (url: string, options: object) => Promise<unknown>;
  getByRole: (role: string, options: object) => { first: () => { click: () => Promise<void> } };
  waitForTimeout: (time: number) => Promise<void>;
  evaluate: <Value>(work: () => Value) => Promise<Value>;
  close: () => Promise<void>;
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

export async function countPages(pages: PageToCount[], root: string): Promise<Inventory["pages"]> {
  if (pages.length === 0) return {};
  const browser = await (await browserOf(root)).launch();
  try {
    const counted: Inventory["pages"] = {};
    for (const { name, url, press = [] } of pages) {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        reducedMotion: "reduce",
      });
      await page.goto(url, { waitUntil: "networkidle" });
      for (const button of press) {
        await page.getByRole("button", { name: button }).first().click();
        await page.waitForTimeout(300);
      }
      counted[name] = await page.evaluate(countPage);
      await page.close();
    }
    return counted;
  } finally {
    await browser.close();
  }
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
  names: string[];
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
  const none: PageCount = { links: [], fields: [], buttons: [], headings: [] };
  return [
    ...Object.entries(before.pages).flatMap(([page, old]) =>
      (Object.keys(none) as (keyof PageCount)[]).map((kind) => ({
        where: page,
        kind,
        names: missing(old[kind], (after.pages[page] ?? none)[kind]),
      })),
    ),
    { where: "source", kind: "handlers", names: missing(before.handlers, after.handlers) },
  ].filter((one) => one.names.length > 0);
}
