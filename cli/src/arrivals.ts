import type { Page, Request, Response } from "playwright";
import type { RuleName } from "./rules.ts";
import { count, list } from "./say.ts";

/** Files of one page that it needs and that did not come, all with the same thing in their place. */
export interface Missing {
  rule: Extract<RuleName, "font-missing" | "file-missing">;
  /** The names of the fonts. Of other files, what they are. */
  what: string[];
  /** Where they were asked for. Nothing for a font that no style sheet brings. */
  files: string[];
  /** What came, such as "got 404". The same words are the same cause. */
  got: string;
  /** What most often leads to it, and what to do. */
  hint?: string;
}

const kinds = { font: "font", stylesheet: "style sheet", script: "script" } as const;
type Kind = keyof typeof kinds;
interface Asked {
  kind: Kind;
  response?: Response;
  /** Why nothing came, in the words of the browser. */
  error?: string;
}

const noAnswer = "got no answer";
const unreadable = "got something that the browser cannot read as a font";
const undeclared = "No style sheet of the page declares it with `@font-face`";
const aPage = "got 200 with a page in place of the file";
const forbidden = "got nothing: the Content-Security-Policy of the page forbids it";

/** What to do about a font. What a server says with a number has one cause more often than any other. */
const hintOf = (got: string) =>
  ({
    [noAnswer]: "Open the address in a browser and find out why the server does not answer",
    [unreadable]:
      "Compare the file with the one in the folder of the style. It is empty, or a step of the build has changed it",
    [undeclared]:
      "Import the style sheet of the style as a whole: one of the files that it takes in declares its fonts",
    [forbidden]: "Allow the address under `font-src` in the policy that the server sends",
  })[got] ??
  (got === aPage || /^got \d+$/.test(got)
    ? "Most often the server or the build hands out `.js` and `.css` only. Let it hand out the font files (`.woff2`) as well"
    : "Open the address in a browser. A font on another server also needs the header `Access-Control-Allow-Origin` there");

/** What came in place of a file. Nothing when the file came, or when it is still on its way. */
async function gotOf({ response, error }: Asked): Promise<string | undefined> {
  if (response && response.status() >= 400) return `got ${response.status()}`;
  if (error) return error === "csp" ? forbidden : `got no answer: ${error}`;
  // Many servers answer with the first page of the application for every address that they do not know.
  const isHtml = /^text\/html\b/.test(response?.headers()["content-type"] ?? "");
  const text = isHtml ? await response?.text().catch(() => "") : "";
  return /^\s*</.test(text ?? "") ? aPage : undefined;
}

interface Font {
  family: string;
  /** Where the style sheets say that it is. Nothing when they cannot be read or name only fonts of the system. */
  urls: string[];
  state: "error" | "loading" | "undeclared";
}

/**
 * Runs in the page. The browser asks for a font only when words need it, so one that has failed is one that somebody
 * would see. `wanted` are the fonts of the style: words can also name one of them that no style sheet declares.
 */
function fontsOfPage(wanted: string[]): Font[] {
  const nameOf = (family = "") => family.trim().replace(/^(["'])(.*)\1$/, "$2");
  const urls = new Map<string, string[]>();
  const read = (sheet: CSSStyleSheet | null) => {
    const walk = (rules: CSSRuleList) => {
      for (const rule of rules)
        if (rule instanceof CSSFontFaceRule) {
          const family = nameOf(rule.style.getPropertyValue("font-family"));
          const from = rule.parentStyleSheet?.href ?? document.baseURI;
          const own = [
            ...rule.style.getPropertyValue("src").matchAll(/url\((["']?)(.*?)\1\)/g),
          ].flatMap(([, , url = ""]) => (url.startsWith("data:") ? [] : new URL(url, from).href));
          urls.set(family, [...(urls.get(family) ?? []), ...own]);
        } else if (rule instanceof CSSImportRule) read(rule.styleSheet);
        else if (rule instanceof CSSGroupingRule) walk(rule.cssRules);
    };
    try {
      if (sheet) walk(sheet.cssRules);
    } catch {
      // The sheet of another server cannot be read.
    }
  };
  const declared = new Set([...document.fonts].map((one) => nameOf(one.family).toLowerCase()));
  const found = new Map<string, Font>();
  for (const { family, status } of document.fonts)
    if (status === "error" || (status === "loading" && !found.has(nameOf(family))))
      found.set(nameOf(family), { family: nameOf(family), urls: [], state: status });
  if (found.size > 0) {
    for (const sheet of [...document.styleSheets, ...document.adoptedStyleSheets]) read(sheet);
    for (const one of found.values()) one.urls = [...new Set(urls.get(one.family))];
  }
  const left = new Set(wanted.filter((one) => !declared.has(one.toLowerCase())));
  const words = document.createTreeWalker(document, NodeFilter.SHOW_TEXT);
  while (left.size > 0 && words.nextNode()) {
    const { nodeValue, parentElement: parent } = words.currentNode;
    if (!parent || !/[\p{L}\p{N}]/u.test(nodeValue ?? "")) continue;
    const family = nameOf(getComputedStyle(parent).fontFamily.split(",")[0]);
    if (!left.has(family) || !parent.checkVisibility({ visibilityProperty: true })) continue;
    left.delete(family);
    found.set(family, { family, urls: [], state: "undeclared" });
  }
  return [...found.values()];
}

/** The same cause once, with everything that it keeps away. */
export function together(all: Missing[]): Missing[] {
  const found = new Map<string, Missing>();
  const both = (one: string[], other: string[] = []) => [...new Set([...other, ...one])].sort();
  for (const one of all) {
    const key = keyOf(one);
    const known = found.get(key);
    found.set(key, {
      ...one,
      what: both(one.what, known?.what),
      files: both(one.files, known?.files),
    });
  }
  return [...found.values()];
}
export const keyOf = ({ rule, got }: Missing) => `${rule} ${got}`;

/** "/assets/one.woff2 and /assets/two.woff2 got 404" */
export function measuredOf({ files, got }: Missing, most = 6): string {
  const more = files.length > most ? [`${files.length - most} more`] : [];
  return [list([...files.slice(0, most), ...more]), got].filter(Boolean).join(" ");
}
/** "Geist and Geist Mono, fonts of Ledger" or "2 scripts" */
export const elementOf = ({ rule, what, files }: Missing, style: string) =>
  rule === "font-missing"
    ? `${list(what)}, ${what.length === 1 ? "a font" : "fonts"} of ${style}`
    : what.length === 1
      ? count(files.length, what[0] ?? "")
      : list(what.map((one) => `${one}s`));

/** Longer than a page is waited for. Until then a font can still come from a machine with much to do. */
const patience = 10_000;

/** Follows which fonts, style sheets and scripts a page asks for, and what comes. */
export class Arrivals {
  private readonly page: Page;
  /** By the first address. The last answer counts, and so does only what the document asks for that stands there. */
  private readonly asked = new Map<string, Asked>();

  constructor(page: Page, isHeld: (request: Request) => boolean) {
    this.page = page;
    const firstOf = (request: Request): string => {
      const before = request.redirectedFrom();
      return before ? firstOf(before) : request.url();
    };
    const put = (request: Request, more: Omit<Asked, "kind">) => {
      const kind = request.resourceType();
      if (kind in kinds) this.asked.set(firstOf(request), { kind: kind as Kind, ...more });
    };
    page.on("request", (one) => put(one, {}));
    page.on("response", (response) => {
      const request = response.request();
      const isNew = request.isNavigationRequest() && request.frame() === page.mainFrame();
      // After an answer with nothing in it the page before stays.
      if (isNew && response.status() !== 204) this.asked.clear();
      put(request, { response });
    });
    page.on("requestfailed", (request) => {
      const { errorText: error = "" } = request.failure() ?? {};
      const isBrokenOff = error === "net::ERR_ABORTED";
      // The browser breaks off an answer that says no, and what a page does not want any more.
      if (isBrokenOff && this.asked.get(firstOf(request))?.response) return;
      if (isBrokenOff || isHeld(request)) this.asked.delete(firstOf(request));
      else put(request, { error });
    });
  }

  /** What the page needs and has not got. Of other servers only the fonts of the style count. */
  async missing(fonts: string[]): Promise<Missing[]> {
    const { page, asked } = this;
    const isOfStyle = ({ family }: Font) => fonts.includes(family);
    let seen = await page.evaluate(fontsOfPage, fonts);
    if (seen.some((one) => isOfStyle(one) && one.state === "loading")) {
      await page
        .waitForFunction(() => document.fonts.status === "loaded", undefined, { timeout: patience })
        .catch(() => undefined);
      seen = await page.evaluate(fontsOfPage, fonts);
    }
    const { origin } = new URL(page.url());
    const isOwn = (url: string) => new URL(url).origin === origin;
    const pathOf = (url: string) => (isOwn(url) ? new URL(url).pathname : url);
    const found: Missing[] = [];
    for (const font of seen) {
      const { family, state, urls } = font;
      const own = isOfStyle(font);
      if (!own && (state === "loading" || urls.length === 0)) continue;
      const put = (got: string, files: string[]) =>
        found.push(
          own
            ? { rule: "font-missing", what: [family], files, got, hint: hintOf(got) }
            : { rule: "file-missing", what: [kinds.font], files, got },
        );
      if (state === "undeclared") {
        put(undeclared, []);
        continue;
      }
      // In the style sheet of another server nobody can read which font has which address.
      const named = urls.length > 0 ? urls : [...asked.keys()];
      const files = named.filter((url) => asked.get(url)?.kind === "font" && (own || isOwn(url)));
      const answers = await Promise.all(
        files.map(async (url) => ({ url, got: await gotOf(asked.get(url) as Asked) })),
      );
      for (const { url, got } of answers) if (got) put(got, [pathOf(url)]);
      if (answers.some((one) => one.got) || (!own && files.length === 0)) continue;
      const left = files.filter((url) => state === "error" || !asked.get(url)?.response);
      put(state === "error" ? unreadable : noAnswer, left.map(pathOf));
    }
    for (const [url, one] of asked) {
      if (one.kind === "font" || !isOwn(url)) continue;
      const got = await gotOf(one);
      if (got)
        found.push({ rule: "file-missing", what: [kinds[one.kind]], files: [pathOf(url)], got });
    }
    return together(found);
  }
}
