import { globSync, readFileSync } from "node:fs";
import type { Page } from "playwright";
import { parseSync } from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { people } from "../example/src/data/people.ts";
import { screens } from "../example/src/routes.ts";
import { type Served, servePreview, settled, type Width } from "../preview/scripts/serve.ts";
import { styles } from "../preview/src/styles.ts";

/**
 * An interface can be in any language, so a style brings no word of its own, and none of a library that it is
 * made with. The example application can be read in Chinese, which has neither spaces nor the letters of
 * English: a word that somebody forgot is seen at once, and so is a label that breaks after every sign.
 */

interface Node {
  type: string;
  start: number;
  value?: unknown;
  name?: { name?: string };
  [key: string]: unknown;
}

/** What is said aloud or shown by an attribute. */
const spoken =
  /^(aria-label|aria-description|aria-roledescription|aria-valuetext|title|placeholder|alt|label)$/;

/** The words that stand in the source of a component and not in the pages of the project. */
function wordsIn(path: string): string[] {
  const code = readFileSync(path, "utf8");
  const { program } = parseSync(path, code, { lang: path.endsWith("x") ? "tsx" : "ts" });
  const found: string[] = [];
  const visit = (node: unknown, parent?: Node) => {
    if (Array.isArray(node)) {
      for (const one of node) visit(one, parent);
      return;
    }
    if (!node || typeof node !== "object" || !("type" in node)) return;
    const one = node as Node;
    const say = (words: unknown) =>
      found.push(`${path}:${code.slice(0, one.start).split("\n").length} ${String(words).trim()}`);
    const text = typeof one.value === "string" ? one.value : "";
    if (one.type === "JSXText" && /\p{L}/u.test(text)) say(text);
    if (one.type === "Literal" && /\p{L}/u.test(text)) {
      if (parent?.type === "JSXAttribute" && spoken.test(parent.name?.name ?? "")) say(text);
      // A default such as `closeLabel = "Close"` is English in every other language.
      if (parent?.type === "AssignmentPattern" && /^\p{Lu}/u.test(text)) say(text);
      if (parent?.type === "Property" && /^\p{Lu}\p{Ll}/u.test(text)) say(text);
    }
    for (const [key, value] of Object.entries(one)) if (key !== "type") visit(value, one);
  };
  visit(program);
  return found;
}

describe.each(styles.map(({ id, name }) => ({ id, name })))("the source of $name", ({ id }) => {
  it("has no words of its own", () => {
    const files = globSync(`styles/${id}/{components,recipes,lib}/**/*.{ts,tsx}`);
    expect(files.length).toBeGreaterThan(20);
    expect(files.flatMap(wordsIn)).toEqual([]);
  });
});

/** What is written in the letters of English in Chinese as well: names of people, codes, units, file types. */
const names = people
  .flatMap((one) => one.name.split(/[\s-]+/))
  .filter((one) => /[A-Za-z]/.test(one));
const same = new RegExp(
  [
    ...names,
    "\\b[A-Z]{2,3}-\\d+\\b",
    "\\b(kg|kn|km|hPa|nm|nT|DU|Pa|mag|cm|GB|MB|KB|UTC|CSV|PDF|Livery|English)\\b",
    // The initials of a person, the name in an empty field for one, an address.
    "\\b[A-Z]{2}\\b",
    "Sofia Lund",
    "\\S+@\\S+",
    "^/\\w+$",
    "⌘K",
  ].join("|"),
  "g",
);

/** Everything on the page that is read or read aloud. */
const readOn = (page: Page) =>
  page.evaluate(() => {
    const said: string[] = [];
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (texts.nextNode()) said.push(texts.currentNode.textContent ?? "");
    for (const one of document.querySelectorAll("body *"))
      for (const name of [
        "aria-label",
        "aria-description",
        "aria-roledescription",
        "aria-valuetext",
        "title",
        "placeholder",
        "alt",
      ])
        said.push(one.getAttribute(name) ?? "");
    return said.map((one) => one.trim()).filter(Boolean);
  });

/**
 * The short labels that break into lines, and what goes past the edge of the window. A title or the head of a
 * column may go on in a second line, but not with a single sign. The same goes for the names in the rows of the
 * example. A name that is longer than its line has to break somewhere, so they are asked for by themselves.
 */
const brokenOn = (page: Page, more = "") =>
  page.evaluate((more) => {
    const found: string[] = [];
    const labels = `nav a, [role=tab], button, [role=button], th, h1, h2, dt, [class*=-state], [class*=-tag]${more}`;
    for (const one of document.querySelectorAll<HTMLElement>(labels)) {
      if (!one.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
      const texts = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
      while (texts.nextNode()) {
        const text = texts.currentNode;
        const words = text.textContent ?? "";
        if (!/\p{sc=Han}{2}/u.test(words)) continue;
        // Words for a screen reader alone have a box of one pixel.
        if ((text.parentElement?.getBoundingClientRect().width ?? 0) < 2) continue;
        const lines = new Map<number, number>();
        for (let at = 0; at < words.length; at += 1) {
          if (!words[at]?.trim()) continue;
          const range = document.createRange();
          range.setStart(text, at);
          range.setEnd(text, at + 1);
          const top = Math.round(range.getBoundingClientRect().top);
          lines.set(top, (lines.get(top) ?? 0) + 1);
        }
        const isTitle = one.matches("h2, dt, th, th *, td *, :not(nav) > h1");
        if (lines.size > 1 && (Math.min(...lines.values()) < 2 || (!isTitle && words.length <= 8)))
          found.push(`"${words}" is on lines of ${[...lines.values()].join(", ")} signs`);
      }
    }
    const { scrollWidth, clientWidth } = document.documentElement;
    if (scrollWidth > clientWidth) found.push(`the page is ${scrollWidth - clientWidth} too wide`);
    return found;
  }, more);

/** Every screen, and the pages that no list of screens has. */
const addresses = [
  ...screens.map((one) => one.address),
  "/flights/FS-214/edit",
  "/stock/diesel",
  "/stock/diesel/edit",
  "/orders/PO-1187",
  "/field-parties/line-a",
  "/team/harada",
  "/team/new",
  "/nowhere",
  "/experiments/whale",
];

describe("the example in Chinese", () => {
  let served: Served;
  beforeAll(async () => {
    served = await servePreview();
  });
  afterAll(() => served.close());

  it.concurrent.each(
    styles.flatMap(({ id, name }) =>
      ([1440, 390] as Width[]).map((width) => ({ id, name, width })),
    ),
  )(
    "has no English word and no broken label in $name at $width",
    {
      timeout: 120_000,
    },
    async ({ id, width }) => {
      const context = await served.open(width, "light");
      await context.addInitScript(() =>
        window.sessionStorage.setItem("livery-example-language", "zh"),
      );
      const page = await context.newPage();
      const wrong: Record<string, string[]> = {};
      for (const address of addresses) {
        await page.goto(`${served.origin}/view/${id}${address}`);
        await settled(page);
        const english = (await readOn(page)).filter((one) =>
          /[A-Za-z]{2,}/.test(one.replace(same, "")),
        );
        const found = [...new Set([...english, ...(await brokenOn(page, ", td [class*=-name]"))])];
        if (found.length > 0) wrong[address] = found;
      }
      await context.close();
      expect(wrong).toEqual({});
    },
  );

  /** Puts names of five or six signs in the place of the short ones, and more of them, as a real product has. */
  const lengthen = (page: Page) =>
    page.evaluate(() => {
      const long = ["已授权的设备", "数据库连接", "命令执行历史", "访问控制规则", "会话录像回放"];
      const short = ["访问控制", "监控告警", "密码保险", "平台管理", "操作审计", "系统设置"];
      const rename = (one: Element, name: string) => {
        const texts = document.createTreeWalker(one, NodeFilter.SHOW_TEXT);
        while (texts.nextNode())
          if (/\p{sc=Han}/u.test(texts.currentNode.textContent ?? "")) {
            texts.currentNode.textContent = name;
            return;
          }
      };
      const row = (all: Element[], names: string[], count: number) => {
        for (let last = all.at(-1); last && all.length < count; last = all.at(-1)) {
          const more = last.cloneNode(true) as Element;
          last.after(more);
          all.push(more);
        }
        for (const [place, one] of all.entries()) rename(one, names[place % names.length] ?? "");
      };
      for (const nav of document.querySelectorAll("nav, [role=tablist]")) {
        const all = [...nav.querySelectorAll("a, h1, [role=tab]")];
        if (all.length < 2 || all.some((one) => one.querySelector("b + span"))) continue;
        if (all.length > 4) row(all, short, 0);
        else row(all, long, 5);
      }
      for (const head of document.querySelectorAll("thead tr"))
        row([...head.querySelectorAll("th")], long, 0);
    });

  it.concurrent.each(
    styles.flatMap(({ id, name }) => [1440, 1024, 768, 390].map((width) => ({ id, name, width }))),
  )(
    "keeps longer names of pages, tabs and columns whole in $name at $width",
    {
      timeout: 60_000,
    },
    async ({ id, width }) => {
      const context = await served.open(width === 390 ? 390 : 1440, "light");
      await context.addInitScript(() =>
        window.sessionStorage.setItem("livery-example-language", "zh"),
      );
      const page = await context.newPage();
      if (width !== 390) await page.setViewportSize({ width, height: 900 });
      const wrong: Record<string, string[]> = {};
      for (const address of [
        "/experiments",
        "/flights",
        "/stock",
        "/flights/FS-214",
        "/settings",
      ]) {
        await page.goto(`${served.origin}/view/${id}${address}`);
        await settled(page);
        await lengthen(page);
        await page.waitForTimeout(100);
        const found = await brokenOn(page);
        if (process.env.LIVERY_PICTURES)
          await page.screenshot({
            path: `${process.env.LIVERY_PICTURES}/long-${id}-${width}${address.replaceAll("/", "_")}.png`,
          });
        if (found.length > 0) wrong[address] = [...new Set(found)];
      }
      await context.close();
      expect(wrong).toEqual({});
    },
  );
});
