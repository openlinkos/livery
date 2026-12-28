import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundle, type Id, at as open } from "./project/bundle.ts";

/**
 * What a project needs and the example application has no use for: more pages than it has, pages that only the account
 * leads to, a list that is longer than its place, short content. Each case was met by a project that took a style.
 */

let browser: Browser;
beforeAll(async () => {
  browser = await chromium.launch();
});
afterAll(() => browser.close());

const desk = { viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" } as const;
const phone = {
  viewport: { width: 390, height: 844 },
  reducedMotion: "reduce",
  isMobile: true,
  hasTouch: true,
} as const;

const project = (id: Id) => {
  let html = "";
  beforeAll(async () => {
    html = await bundle(id, `${id}.tsx`);
  });
  return (show: string, size: BrowserContextOptions, work: (page: Page) => Promise<void>) =>
    open(browser, { html, address: `/?show=${show}`, ...size }, async (page) => {
      await page.getByRole("heading").first().waitFor();
      if (process.env.LIVERY_PICTURES)
        await page.screenshot({
          path: `${process.env.LIVERY_PICTURES}/${id}-${show}-${size.viewport?.width}.png`,
        });
      await work(page);
    });
};
const wide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

describe("Ledger in a project", { timeout: 6_000 }, () => {
  const at = project("ledger");

  it("names the parts of a menu with many pages", () =>
    at("frame", desk, async (page) => {
      const menu = page.getByRole("navigation", { name: "访问控制" });
      expect(await menu.getByRole("link").allTextContents()).toEqual([
        "主机",
        "数据库",
        "会话录像2",
        "命令执行历史",
        "规则",
      ]);
      const parts = menu.getByRole("heading", { level: 3 });
      expect(await parts.allTextContents()).toEqual(["记录", "权限"]);
      const top = async (words: string) => (await menu.getByText(words).boundingBox())?.y ?? 0;
      expect(await top("数据库")).toBeLessThan(await top("记录"));
      expect(await top("记录")).toBeLessThan(await top("会话录像"));
    }));

  it("leaves a function out of the bar that only the account leads to, and shows its pages", () =>
    at("account", desk, async (page) => {
      const functions = page.getByRole("navigation", { name: "功能" });
      expect(await functions.getByRole("link").allTextContents()).toEqual(["概览", "访问控制2"]);
      const menu = page.getByRole("navigation", { name: "我的账户" });
      expect(await menu.getByRole("link").allTextContents()).toEqual(["个人资料", "通知方式"]);
    }));

  it("shows the rest of a short list, and leads to the whole of a ranking", () =>
    at("overview", desk, async (page) => {
      const list = page.getByRole("region", { name: "待处理" });
      expect(await list.getByRole("listitem").count()).toBe(3);
      await list.getByRole("button", { name: "展开全部 5 项" }).click();
      expect(await list.getByRole("listitem").count()).toBe(5);
      const all = page.getByRole("link", { name: "查看全部会话" });
      expect(await all.getAttribute("href")).toBe("/sessions");
    }));

  it("keeps every action of an object whole on a phone", () =>
    at("object", phone, async (page) => {
      const buttons = await page.locator(".ledger-object-actions").getByRole("button").all();
      expect(buttons.length).toBe(5);
      for (const button of buttons) {
        const box = await button.boundingBox();
        expect(box && box.x + box.width).toBeLessThanOrEqual(390);
        expect(box?.height).toBeLessThan(56);
        const words = await button.evaluate((one) => {
          const range = document.createRange();
          range.selectNodeContents(one);
          return range.getBoundingClientRect().width;
        });
        expect(words).toBeLessThan((box?.width ?? 0) - 8);
      }
    }));

  it.each(["frame", "account", "overview", "object"])("fits a phone: %s", (show) =>
    at(show, phone, async (page) => expect(await wide(page)).toBeLessThanOrEqual(0)),
  );
});

describe("Docket in a project", { timeout: 6_000 }, () => {
  const at = project("docket");

  it("leaves a function out of the column that only the account leads to, and names its pages", () =>
    at("account", desk, async (page) => {
      const functions = page.getByRole("navigation", { name: "功能" });
      expect(await functions.getByRole("link").allTextContents()).toEqual(["概览"]);
      const head = page.getByRole("navigation", { name: "个人资料" });
      expect(await head.getByRole("link").allTextContents()).toEqual(["通知方式"]);
    }));

  it("keeps every answer on a phone, with the main one in the lower right corner", () =>
    at("answers", phone, async (page) => {
      expect(await wide(page)).toBeLessThanOrEqual(0);
      const boxes: { x: number; y: number; width: number; height: number }[] = [];
      for (const button of await page.locator(".docket-foot").getByRole("button").all()) {
        const box = await button.boundingBox();
        if (box) boxes.push(box);
      }
      expect(boxes.length).toBe(7);
      for (const box of boxes) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(390);
      }
      const main = boxes.at(-1);
      expect(main && main.x + main.width).toBe(Math.max(...boxes.map((one) => one.x + one.width)));
      expect(main && main.y + main.height).toBe(
        Math.max(...boxes.map((one) => one.y + one.height)),
      );
    }));

  it("is smaller where a part of a page is empty than where the page is", () =>
    at("empty", desk, async (page) => {
      for (const name of ["还没有执行过命令", "执行记录加载失败"]) {
        const title = page.getByRole("heading", { name });
        const plane = page.locator("section.docket-empty").filter({ has: title });
        expect((await plane.boundingBox())?.height).toBeLessThan(260);
        const size = (one: Element) => Number.parseFloat(getComputedStyle(one).fontSize);
        const largest = await page.getByRole("heading", { level: 1 }).evaluate(size);
        expect(await title.evaluate(size)).toBeLessThan(largest);
      }
    }));

  it("puts a matter with nothing but its name at the beginning of its plane, and leaves no half empty", () =>
    at("desk", desk, async (page) => {
      const state = await page.getByText("故障", { exact: true }).first().boundingBox();
      const name = await page.getByRole("heading", { name: "图片" }).boundingBox();
      expect(Math.abs((name?.x ?? 0) - (state?.x ?? 99))).toBeLessThan(4);
      expect(name?.y).toBeGreaterThan(state?.y ?? 0);
      const plane = await page.locator(".docket-desk-matter").boundingBox();
      expect(plane?.height).toBeLessThan(240);
    }));

  it.each(["account", "empty", "desk"])("fits a phone: %s", (show) =>
    at(show, phone, async (page) => expect(await wide(page)).toBeLessThanOrEqual(0)),
  );
});
