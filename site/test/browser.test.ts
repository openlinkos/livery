import { createRequire } from "node:module";
import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Mode, openSite, type Site, staged, type Width } from "../scripts/browser.ts";
import { siteOf } from "../src/site.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
/** A page of each kind, in both languages. */
const kinds = [
  ...new Map(
    [...siteOf().pages]
      .filter(([, page]) => page.type !== "lost")
      .map(([address, page]) => [
        `${page.type} ${page.language} ${"what" in page ? page.what : ""}`,
        address,
      ]),
  ).values(),
];

const looks = ([1440, 390] as Width[]).flatMap((width) =>
  (["light", "dark"] as Mode[]).map((mode) => [width, mode] as const),
);

describe.each(looks)("at %i in %s", (width, mode) => {
  it("every kind of page is without errors, fits its window and passes axe", {
    timeout: 180_000,
  }, async () => {
    // axe is put into the page from outside, which the policy of the site would refuse.
    const context = await site.visit(width, mode);
    const page = await context.newPage();
    const wrong: string[] = [];
    const say = (words: string) => wrong.push(`${new URL(page.url()).pathname}: ${words}`);
    page.on("console", (one) => {
      if (["error", "warning"].includes(one.type())) say(one.text());
    });
    page.on("pageerror", (one) => say(one.message));
    page.on("requestfailed", (one) => {
      if (!one.failure()?.errorText.includes("ABORTED")) say(`${one.url()} did not load`);
    });
    for (const address of kinds) {
      await page.goto(address);
      await staged(page);
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      if (wide > 0) say(`${wide} pixels too wide`);
      const { violations } = await analysed(page);
      for (const one of violations) say(`${one.id} at ${one.nodes[0]?.target}`);
    }
    await context.close();
    expect(wrong).toEqual([]);
  });
});

async function analysed(page: Page) {
  await page.evaluate(await axeSource());
  return page.evaluate(() =>
    (
      window as unknown as {
        axe: {
          run: (
            of: object,
            how: object,
          ) => Promise<{ violations: { id: string; nodes: { target: string }[] }[] }>;
        };
      }
    ).axe.run(
      // The application in the stage has its own test: test/measure.test.ts.
      { exclude: [["iframe"]] },
      { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"], iframes: false },
    ),
  );
}
let source: Promise<string> | undefined;
const axeSource = () => {
  source ??= import("node:fs/promises").then((fs) => fs.readFile(axe, "utf8"));
  return source;
};

describe("a keyboard", () => {
  it("skips the menu, reaches what can be chosen and copies the text for an agent", async () => {
    const context = await site.visit(1440, "light");
    await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: site.origin });
    const page = await context.newPage();
    await page.goto("/");
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.getAttribute("href"))).toBe(
      "#content",
    );
    await page.keyboard.press("Enter");
    const copy = page.getByRole("button", { name: "Copy" });
    for (let step = 0; step < 6; step++) {
      await page.keyboard.press("Tab");
      if (await copy.evaluate((one) => one === document.activeElement)) break;
    }
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Copied" }).waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("spec/use.md");
    expect(text).toContain("node ../livery/cli/bin/livery.js");
    await context.close();
  });

  it("changes what the stage shows", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    await page.goto("/");
    await staged(page);
    await page.getByRole("radio", { name: "Light" }).focus();
    await page.keyboard.press("ArrowRight");
    expect(await page.getByRole("radio", { name: "Dark" }).getAttribute("aria-checked")).toBe(
      "true",
    );
    const mode = await page.evaluate(
      () => document.querySelector("iframe")?.contentDocument?.documentElement.dataset.mode,
    );
    expect(mode).toBe("dark");
    await context.close();
  });
});

describe("a person who asked for less movement", () => {
  it("sees nothing move on the site", async () => {
    const context = await site.visit(1440, "light");
    const page = await context.newPage();
    for (const address of ["/", "/styles", "/agents"]) {
      await page.goto(address, { waitUntil: "commit" });
      await page.locator("h1").waitFor();
      const moving = await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((one) => Number(one.effect?.getComputedTiming().duration ?? 0) > 1).length,
      );
      expect(moving, address).toBe(0);
    }
    await context.close();
  });
});

describe("without scripts", () => {
  it("everything can be read, and the menu opens on a phone", async () => {
    const context = await site.visit(390, "light", { javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/spec/use");
    const menu = page.locator(".ledger-document-menu > summary");
    await menu.click();
    await page.getByRole("link", { name: "Vocabulary" }).click();
    expect(new URL(page.url()).pathname).toBe("/spec/vocabulary");
    await page.goto("/");
    expect(await page.getByText("spec/use.md").count()).toBeGreaterThan(0);
    expect(await page.locator(".ledger-stage img").isVisible()).toBe(true);
    await context.close();
  });
});

describe("a new visitor", () => {
  /** What is loaded for the first page before one scrolls or presses anything, in thousands of bytes. */
  const budget = { 1440: { all: 275, before: 215 }, 390: { all: 245, before: 215 } };

  it.each([1440, 390] as Width[])(
    "at %i loads little before the page can be used",
    async (width) => {
      const context = await site.visit(width, "light");
      const page = await context.newPage();
      const session = await context.newCDPSession(page);
      await session.send("Network.enable");
      const sizes = new Map<string, number>();
      const names = new Map<string, string>();
      session.on("Network.responseReceived", (one) => names.set(one.requestId, one.response.url));
      session.on("Network.loadingFinished", (one) =>
        sizes.set(one.requestId, one.encodedDataLength),
      );
      await page.goto("/", { waitUntil: "load" });
      const thousands = (of: (name: string) => boolean) =>
        [...sizes]
          .filter(([id]) => of(names.get(id) ?? ""))
          .reduce((sum, [, size]) => sum + size, 0) / 1000;
      const before = thousands((name) => !/\/view\//.test(name) && !/\.webp$/.test(name));
      expect(before).toBeLessThan(budget[width].before);
      expect(thousands(() => true)).toBeLessThan(budget[width].all);
      await context.close();
    },
  );
});
