// The looks of the site: chosen without loading the page again, written in its address, and kept.
import type { Page } from "playwright";
import { expect, test } from "vitest";
import { other, phone, quiet, useSite, usual } from "./site.ts";

const open = useSite();

const choose = async (page: Page, ...names: string[]) => {
  await page
    .getByRole("complementary", { name: /How it looks|外观/ })
    .getByRole("button")
    .click();
  const panel = page.getByRole("dialog", { name: /How it looks|外观/ });
  for (const name of names) await panel.getByRole("radio", { name, exact: true }).click();
  await page.keyboard.press("Escape");
};
const look = (page: Page) =>
  page.evaluate(() => {
    const { documentElement: root } = document;
    const style = getComputedStyle(root);
    return {
      ground: style.getPropertyValue("--lv-color-surface-page").trim(),
      font: style.getPropertyValue("--lv-text-body-font-family").trim(),
      isDark: getComputedStyle(root).colorScheme === "dark",
      lang: root.lang,
      dir: root.dir,
      density: root.dataset.density,
      motion: root.dataset.motion,
    };
  });
const query = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);
/** Something that a page loses when it is loaded again. */
const mark = (page: Page) => page.evaluate(() => void Object.assign(window, { isSame: true }));
const isSame = (page: Page) => page.evaluate(() => "isSame" in window);

/** What a press on the switch at the top does. It stands at the same place on every page. */
const wear = (page: Page, title: string) =>
  page.getByRole("banner").getByRole("radio", { name: title, exact: true }).click();
/** Whether the document has the sheet of a style, and no other. */
const worn = (page: Page) =>
  page.evaluate(() => {
    const sheets = [...document.querySelectorAll<HTMLLinkElement>("link[data-look]")];
    const on = sheets.filter(({ media, sheet }) => media !== "not all" && sheet);
    return [document.documentElement.dataset.look, on.map(({ dataset }) => dataset.look).join()];
  });

test.each(["/", "/components/button", "/styles", "/spec/tokens", "/pages/console"])(
  "puts all of %s into another style, and back",
  async (path) => {
    await open(path, async ({ page, problems }) => {
      await page.getByRole("heading", { level: 1 }).waitFor();
      await quiet(page);
      await mark(page);
      const before = await look(page);
      await wear(page, other.title);
      await expect.poll(() => query(page).style).toBe(other.name);
      await expect.poll(() => worn(page)).toEqual([other.name, other.name]);
      const after = await look(page);
      expect(after.ground).not.toBe(before.ground);
      await wear(page, usual.title);
      await expect.poll(() => worn(page)).toEqual([usual.name, usual.name]);
      expect(await look(page)).toEqual(before);
      expect(query(page)).toEqual({ style: usual.name });
      expect(await isSame(page)).toBe(true);
      expect(problems).toEqual([]);
    });
  },
);

test("shows the page of a style in that style, whatever one has chosen", async () => {
  await open(`/?style=${other.name}`, async ({ page, problems }) => {
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.goto(new URL(`/styles/${usual.name}`, page.url()).href);
    await page.getByRole("heading", { name: usual.title, level: 1 }).waitFor();
    await quiet(page);
    expect((await worn(page))[0]).toBe(usual.name);
    // Another one is another page, and the choice is what it was before when one leaves.
    await mark(page);
    await wear(page, other.title);
    await page.getByRole("heading", { name: other.title, level: 1 }).waitFor();
    expect(new URL(page.url()).pathname).toBe(`/styles/${other.name}`);
    await expect.poll(async () => (await worn(page))[0]).toBe(other.name);
    expect(await isSame(page)).toBe(true);
    expect(problems).toEqual([]);
  });
});

test("changes the style also when the window changes meanwhile", async () => {
  await open("/pages/console/overview", async ({ page, problems }) => {
    const bar = page.getByRole("navigation", { name: "About this screen" });
    const titles = [other.title, usual.title, other.title, usual.title, other.title];
    for (const [index, title] of titles.entries()) {
      await bar.getByRole("radio", { name: title, exact: true }).click();
      await page.setViewportSize({ width: 1000, height: 700 + index * 20 });
      await page.waitForTimeout(500);
    }
    expect(query(page).style).toBe(other.name);
    expect(problems).toEqual([]);
  });
});

test("keeps two choices of which the first one still waits for its movement", async () => {
  await open("/pages/console/overview", async ({ page, problems }) => {
    await page.getByRole("complementary", { name: "How it looks" }).getByRole("button").click();
    const panel = page.getByRole("dialog", { name: "How it looks" });
    await panel.getByRole("radio", { name: "Dark", exact: true }).waitFor();
    await panel.evaluate((one) => {
      const options = [...one.querySelectorAll<HTMLElement>("[role=radio]")];
      for (const name of ["Dark", "Compact"]) {
        options.find(({ textContent }) => textContent?.trim() === name)?.click();
      }
    });
    await page.waitForTimeout(1000);
    expect(query(page)).toMatchObject({ mode: "dark", density: "compact" });
    expect(await look(page)).toMatchObject({ isDark: true, density: "compact" });
    expect(problems).toEqual([]);
  });
});

test("goes to another page also when the window changes meanwhile", async () => {
  await open("/agents", async ({ page, problems }) => {
    await page.setViewportSize({ width: 1200, height: 700 });
    await quiet(page);
    for (const [index, name] of [
      "Components",
      "Styles",
      "Specification",
      "Get started",
    ].entries()) {
      await page.getByRole("navigation").getByRole("link", { name, exact: true }).first().click();
      for (let step = 0; step < 6; step++) {
        await page.setViewportSize({ width: 1200, height: 700 + ((index * 6 + step) % 9) * 20 });
        await page.waitForTimeout(25);
      }
      await page.getByRole("heading", { name: new RegExp(name, "i"), level: 1 }).waitFor();
      // A picture is drawn again soon, and not only when the browser gives up after four seconds.
      const wait = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            const start = performance.now();
            requestAnimationFrame(() => resolve(performance.now() - start));
          }),
      );
      expect(wait).toBeLessThan(2500);
    }
    expect(problems).toEqual([]);
  });
});

test("fetches a style only when somebody is about to choose it", async () => {
  await open("/components/button", async ({ page }) => {
    await page.locator(".stage").first().waitFor();
    await quiet(page);
    const sheets = () => page.locator("link[data-look]").evaluateAll((all) => all.length);
    expect(await sheets()).toBe(1);
    await page.getByRole("banner").getByRole("radio", { name: other.title }).hover();
    await expect.poll(sheets).toBe(2);
    expect((await worn(page))[0]).toBe(usual.name);
  });
});

test("changes everything else without loading the page again, and writes it in the address", async () => {
  await open("/pages/console/machines", async ({ page, problems }) => {
    await page.getByRole("heading", { name: "Machines", level: 1 }).waitFor();
    await mark(page);
    await choose(page, "Dark", "Compact", "简体中文", "从右到左", "关闭");
    await page.getByRole("heading", { name: "机器", level: 1 }).waitFor();
    const chosen = {
      isDark: true,
      lang: "zh-CN",
      dir: "rtl",
      density: "compact",
      motion: "none",
    };
    expect(await look(page)).toMatchObject(chosen);
    expect(query(page)).toMatchObject({
      style: usual.name,
      mode: "dark",
      density: "compact",
      language: "zh-CN",
      direction: "rtl",
      motion: "none",
    });
    expect(await isSame(page)).toBe(true);

    // Whoever gets the link sees the same.
    const { pathname, search } = new URL(page.url());
    await open(pathname + search, async ({ page: other }) => {
      await other.getByRole("heading", { name: "机器", level: 1 }).waitFor();
      expect(await look(other)).toEqual(await look(page));
    });

    // And the device remembers it.
    await page.goto(new URL("/spec/tokens", page.url()).href);
    await page.getByRole("heading", { level: 1 }).waitFor();
    expect(await look(page)).toMatchObject(chosen);
    expect(problems).toEqual([]);
  });
});

test("follows the system until somebody chooses", async () => {
  await open(
    "/",
    async ({ page }) => {
      await page.locator("h1").first().waitFor();
      const isDark = async () => (await look(page)).ground;
      const dark = await isDark();
      await page.emulateMedia({ colorScheme: "light" });
      await expect.poll(isDark).not.toBe(dark);
      await choose(page, "Dark");
      await expect.poll(isDark).toBe(dark);
      await choose(page, "Auto");
      await expect.poll(isDark).not.toBe(dark);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await expect.poll(async () => (await look(page)).motion).toBe("reduced");
    },
    { colorScheme: "dark" },
  );
});

test("speaks the language of the browser when nobody has chosen one", async () => {
  await open(
    "/",
    async ({ page }) => {
      await page.getByRole("heading", { name: /整个项目换一套样子/, level: 1 }).waitFor();
      expect((await look(page)).lang).toBe("zh-CN");
    },
    { locale: "zh-CN" },
  );
});

test("keeps the looks from page to page, and goes back through them", async () => {
  await open(
    "/",
    async ({ page, problems }) => {
      await page.locator("h1").first().waitFor();
      await mark(page);
      await wear(page, other.title);
      await expect.poll(() => query(page).style).toBe(other.name);
      // In a narrow window the areas are in the menu.
      await page.getByRole("banner").getByRole("button", { name: "Menu" }).click();
      const menu = page.getByRole("dialog", { name: "Menu" });
      await menu.getByRole("link", { name: "Components", exact: true }).click();
      await page.getByRole("heading", { name: "Components", level: 1 }).waitFor();
      await expect.poll(() => menu.count()).toBe(0);
      expect(query(page).style).toBe(other.name);
      await page.goBack();
      await page.getByRole("heading", { name: /Restyle a whole project/, level: 1 }).waitFor();
      expect(query(page).style).toBe(other.name);
      expect(await isSame(page)).toBe(true);
      expect(problems).toEqual([]);
    },
    phone,
  );
});

test("leads from a screen to the next one and back to the list", async () => {
  await open(`/pages/console/overview?style=${other.name}`, async ({ page, problems }) => {
    await page.getByRole("heading", { name: "Overview", level: 1 }).waitFor();
    const bar = page.getByRole("navigation", { name: "About this screen" });
    await bar.getByRole("link", { name: "Next screen" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/pages/console/overview.first-use");
    await bar.getByRole("link", { name: "Previous screen" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/pages/console/overview");
    // It goes out of the way, and comes back.
    await bar.getByRole("button", { name: "Hide this bar" }).click();
    expect(await bar.count()).toBe(0);
    await page.getByRole("button", { name: "Show the bar of Livery" }).click();
    await bar.getByRole("link", { name: "All screens" }).click();
    await page.getByRole("heading", { name: "A complete console", level: 1 }).waitFor();
    expect(query(page).style).toBe(other.name);
    expect(problems).toEqual([]);
  });
});

test("has everything about a screen in a bar on a phone", async () => {
  await open(
    "/pages/console/alerts",
    async ({ page, problems }) => {
      const bar = page.getByRole("navigation", { name: "About this screen" });
      await bar.getByRole("radio", { name: other.title }).click();
      await expect.poll(() => query(page).style).toBe(other.name);
      await choose(page, "Dark", "Compact");
      expect(query(page)).toMatchObject({ mode: "dark", density: "compact" });
      const box = await bar.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
      expect(problems).toEqual([]);
    },
    phone,
  );
});
