import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { takeCensus } from "../cli/src/census.ts";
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
      await page.locator("h1:visible, [role=dialog]").first().waitFor();
      if (process.env.LIVERY_PICTURES)
        await page.screenshot({
          path: `${process.env.LIVERY_PICTURES}/${id}-${show}-${size.viewport?.width}.png`,
        });
      await work(page);
    });
};
const wide = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** Every width from that of a small phone to that of a desk, in steps in which no fault hides. */
const widths = Array.from({ length: 94 }, (_, step) => 320 + step * 12);
/** What `wrong` finds at each of them, with the widths at which it does. */
async function throughout(page: Page, wrong: (page: Page) => Promise<string[]>) {
  const found: Record<string, number[]> = {};
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    for (const one of await wrong(page)) found[one] = [...(found[one] ?? []), width];
  }
  return found;
}
/** Figures whose words go past their own plane, or whose plane goes past the place that they have. */
const pastPlane = (planes: string) => (page: Page) =>
  page.locator(planes).evaluateAll((all) =>
    all.flatMap((plane) => {
      const words = document.createRange();
      words.selectNodeContents(plane);
      const end = Math.max(...[...words.getClientRects()].map((one) => one.right));
      const own = plane.getBoundingClientRect().right;
      const place = plane.closest("section, article, main")?.getBoundingClientRect().right ?? 0;
      return end > own + 0.5 || own > place + 0.5 ? [plane.textContent ?? ""] : [];
    }),
  );
/** Names that go past the window or are cut off, so that nobody can read the end of them. */
const lostNames = (page: Page, person: string) =>
  page.locator(person).evaluateAll((all) =>
    all.flatMap((one) => {
      const words = document.createRange();
      words.selectNodeContents(one);
      const end = Math.max(...[...words.getClientRects()].map((rect) => rect.right));
      const cut = [one, ...one.querySelectorAll("*")].some(
        (part) =>
          getComputedStyle(part).display !== "inline" && part.scrollWidth > part.clientWidth,
      );
      const parent = one.parentElement;
      return end > innerWidth || cut ? [`${parent?.tagName}: ${one.textContent}`] : [];
    }),
  );
/** The names of what can be filled in on the page of the fields, as a screen reader says them. */
const fieldNames = async (page: Page) => {
  const main = page.getByRole("main");
  const said = await main.ariaSnapshot();
  return [...said.matchAll(/- (?:textbox|combobox|radiogroup) "([^"]+)"/g)].map((one) => one[1]);
};
const ownNames = [
  ...["开始", "结束", "旧密码", "新密码"],
  ...["第一层", "第二层", "第三层", "第四层", "说明"],
];

/**
 * A field of the interface before that had to be filled in. In a real product a hundred of them lost their mark, because
 * nothing in the style said where it goes, and some could be sent empty, because every form here is `noValidate`.
 */
const needs = (at: ReturnType<typeof project>) => {
  const needed = ["名称", "命令", "分钟", "密码", "主机", "备用主机", "第一台", "最后一台"];
  const send = (page: Page) => page.getByRole("button", { name: "保存" }).click();
  const said = (page: Page) => page.getByText(/^请填写.+。$/).allTextContents();

  it("says of whatever control a field has that it has to be filled in, also with something in it", () =>
    at("needed&filled", desk, async (page) => {
      // `livery compare` reads it in this way.
      const { fields } = await page.evaluate(takeCensus, []);
      const marked = Object.fromEntries(fields.map(({ label, required }) => [label, required]));
      for (const label of [...needed, "验证码", "日期"])
        expect(marked, label).toHaveProperty(label, true);
      expect(marked).toHaveProperty("备注", false);
    }));

  it("does not send a form without what it needs, and says so at each field until it is there", () =>
    at("needed", desk, async (page) => {
      // Spaces are nothing.
      await page.getByRole("textbox", { name: "名称" }).fill("  ");
      await send(page);
      const missing = [...needed, "验证码", "日期", "附件"].map((label) => `请填写${label}。`);
      await expect.poll(() => said(page)).toEqual(missing);
      await expect
        .poll(() => page.getByRole("textbox", { name: "名称" }).evaluate(isFocused))
        .toBe(true);
      const fill = async (label: string, work: () => Promise<void>) => {
        await work();
        missing.splice(missing.indexOf(`请填写${label}。`), 1);
        await expect.poll(() => said(page), { message: label }).toEqual(missing);
      };
      for (const label of ["名称", "命令", "分钟", "密码"])
        await fill(label, () => page.getByRole("textbox", { name: label, exact: true }).fill("5"));
      await send(page);
      await expect
        .poll(() => page.getByRole("combobox", { name: "主机", exact: true }).evaluate(isFocused))
        .toBe(true);
      await fill("主机", async () => {
        await page.getByRole("combobox", { name: "主机", exact: true }).click();
        await page.getByRole("option", { name: "第 2 台" }).click();
      });
      await fill("备用主机", async () => {
        await page.getByRole("combobox", { name: "备用主机" }).fill("2");
        await page.getByRole("option", { name: "第 2 台" }).click();
      });
      for (const label of ["第一台", "最后一台"])
        await fill(label, () =>
          page.getByRole("radiogroup", { name: label }).getByRole("radio").first().click(),
        );
      await fill("验证码", () =>
        page.getByRole("textbox", { name: "验证码" }).pressSequentially("12"),
      );
      await send(page);
      const day = page.getByRole("button", { name: /^日期/ });
      await expect.poll(() => day.evaluate(isFocused)).toBe(true);
      await fill("日期", async () => {
        await day.click();
        await page.getByRole("gridcell").getByRole("button").nth(10).click();
      });
      await send(page);
      const choose = page.locator("button", { hasText: "选择文件" });
      await expect.poll(() => choose.evaluate(isFocused)).toBe(true);
      await fill("附件", () =>
        page
          .locator("input[type=file]")
          .setInputFiles({ name: "1.txt", mimeType: "text/plain", buffer: Buffer.from("1") }),
      );
      await send(page);
      await page.getByRole("heading", { name: "已保存" }).waitFor();
    }));

  it("leaves the focus where somebody went after sending the form", () =>
    at("needed", desk, async (page) => {
      const command = page.getByRole("textbox", { name: "命令" });
      const button = await page.getByRole("button", { name: "保存" }).elementHandle();
      await command.evaluate(async (one: HTMLElement, button) => {
        (button as HTMLElement).focus();
        (button as HTMLElement).click();
        one.focus();
        for (const _ of [1, 2, 3]) await new Promise(requestAnimationFrame);
      }, button);
      await page.getByText("请填写名称。").waitFor();
      expect(await command.evaluate(isFocused)).toBe(true);
    }));

  it.each(["dialog", "door", "settings"])("holds a field that is needed: %s", (place) =>
    at(place, desk, async (page) => {
      const name = page.getByRole("textbox", { name: "名称" });
      await send(page);
      await page.getByText("请填写名称。").waitFor();
      await expect.poll(() => name.evaluate(isFocused)).toBe(true);
      await name.fill("网关");
      await page.getByText("请填写名称。").waitFor({ state: "detached" });
      await send(page);
      await page.getByRole("heading", { name: "已保存" }).waitFor();
    }),
  );
};
const isFocused = (one: Element) => one === document.activeElement;

describe("Ledger in a project", { timeout: 6_000 }, () => {
  const at = project("ledger");
  needs(at);

  it("shows on a phone every column that does not say that it is hidden there", () =>
    at("columns", phone, async (page) => {
      const row = page.getByRole("row").filter({ hasText: "边缘网关" });
      for (const value of ["王芳", "4", "09:30"])
        await row.getByText(value, { exact: true }).waitFor();
      expect(await row.getByText("2.14").isVisible()).toBe(false);
    }));

  it("keeps every figure in its place at every width", { timeout: 20_000 }, () =>
    at("open", desk, async (page) => {
      expect(await throughout(page, pastPlane(".ledger-figures > div"))).toEqual({});
    }),
  );

  it("shows a long name of a person whole on a phone", () =>
    at("people", { ...phone, viewport: { width: 360, height: 800 } }, async (page) => {
      expect(await lostNames(page, ".ledger-person")).toEqual([]);
      expect(await wide(page)).toBeLessThanOrEqual(0);
    }));

  it(
    "keeps a table with a long name of a person in its sheet at every width",
    {
      timeout: 20_000,
    },
    () =>
      at("people", desk, async (page) => {
        const past = (page: Page) =>
          page
            .locator(".ledger-table")
            .evaluateAll((all) =>
              all.flatMap((one) =>
                one.scrollWidth > one.clientWidth ? [one.textContent ?? ""] : [],
              ),
            );
        expect(await throughout(page, past)).toEqual({});
      }),
  );

  it("names each control in a field by its own name, when it has one", () =>
    at("fields", desk, async (page) => expect(await fieldNames(page)).toEqual(ownNames)));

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

  it("tells the project what is typed in the search, for entries that come from a server", () =>
    at("search", desk, async (page) => {
      await page.getByRole("combobox").fill("frank");
      // Enter takes the entry that is marked, also when it came after the letters.
      await page.getByRole("option", { name: "db-frankfurt", selected: true }).waitFor();
      expect(await page.getByRole("option").count()).toBe(1);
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
  needs(at);

  it("shows on a phone every column that does not say that it is left out there", () =>
    at("columns", phone, async (page) => {
      const row = page.getByRole("row").filter({ hasText: "边缘网关" });
      for (const value of ["王芳", "4", "09:30"])
        await row.getByText(value, { exact: true }).waitFor();
      expect(await row.getByText("2.14").isVisible()).toBe(false);
      // A bare number says nothing without the name of its column, whose head a phone does not show.
      const names = await row
        .getByRole("cell")
        .evaluateAll((cells) => cells.map((one) => getComputedStyle(one, "::before").content));
      expect(names.filter((one) => one !== "none")).toEqual(['"负责人"', '"检查"']);
    }));

  it("keeps every figure on its plane at every width", { timeout: 20_000 }, () =>
    at("open", desk, async (page) => {
      expect(await throughout(page, pastPlane(".docket-figures > div"))).toEqual({});
    }),
  );

  it("covers the place in the list with no answer at any width", { timeout: 20_000 }, () =>
    at("open", desk, async (page) => {
      const covered = (page: Page) =>
        page.locator(".docket-turn > span").evaluate((place) => {
          const words = place.getBoundingClientRect();
          return [...document.querySelectorAll(".docket-foot-answers button")].flatMap((answer) => {
            const box = answer.getBoundingClientRect();
            const apart =
              box.left >= words.right ||
              box.right <= words.left ||
              box.top >= words.bottom ||
              box.bottom <= words.top;
            return words.width === 0 || apart ? [] : [answer.textContent ?? ""];
          });
        });
      expect(await throughout(page, covered)).toEqual({});
    }),
  );

  it("shows a long name of a person whole on a phone", () =>
    at("people", { ...phone, viewport: { width: 360, height: 800 } }, async (page) => {
      expect(await lostNames(page, ".docket-person")).toEqual([]);
      expect(await wide(page)).toBeLessThanOrEqual(0);
    }));

  it("keeps a long name of a person in its column at every width", { timeout: 20_000 }, () =>
    at("people", desk, async (page) => {
      const past = (page: Page) =>
        page.locator("td > .docket-person").evaluateAll((all) =>
          all.flatMap((one) => {
            const column = one.closest("td")?.getBoundingClientRect().right ?? 0;
            const past = one.getBoundingClientRect().right > column + 0.5;
            return past ? [one.closest("table")?.textContent ?? ""] : [];
          }),
        );
      expect(await throughout(page, past)).toEqual({});
    }),
  );

  it("names each control in a field by its own name, when it has one", () =>
    at("fields", desk, async (page) => expect(await fieldNames(page)).toEqual(ownNames)));

  it("leaves a function out of the column that only the account leads to, and names its pages", () =>
    at("account", desk, async (page) => {
      const functions = page.getByRole("navigation", { name: "功能" });
      expect(await functions.getByRole("link").allTextContents()).toEqual(["概览"]);
      const head = page.getByRole("navigation", { name: "个人资料" });
      expect(await head.getByRole("link").allTextContents()).toEqual(["通知方式"]);
    }));

  it("tells the project what is typed in the search, for entries that come from a server", () =>
    at("search", desk, async (page) => {
      await page.getByRole("combobox").fill("frank");
      // Enter takes the entry that is marked, also when it came after the letters.
      await page.getByRole("option", { name: "db-frankfurt", selected: true }).waitFor();
      expect(await page.getByRole("option").count()).toBe(1);
    }));

  it("unfolds the line that the address asks for, and tells the page which are unfolded", () =>
    at("records", desk, async (page) => {
      await expect.poll(() => page.getByText("内容 39", { exact: true }).isVisible()).toBe(true);
      const box = await page.getByText("内容 39", { exact: true }).boundingBox();
      expect((box?.y ?? 9999) + (box?.height ?? 0)).toBeLessThanOrEqual(900);
      await page.getByRole("button", { name: "第 38 条的内容" }).click();
      await page.getByRole("heading", { name: "展开：39、38" }).waitFor();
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
