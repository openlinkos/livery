import { createRequire } from "node:module";
import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kindsOf, type Mode, openSite, type Site, staged, type Width } from "../scripts/browser.ts";
import { serveInPieces } from "./pieces.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const kinds = kindsOf();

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
    const copy = page.getByRole("button", { name: "Copy the text", exact: true });
    for (let step = 0; step < 6; step++) {
      await page.keyboard.press("Tab");
      if (await copy.evaluate((one) => one === document.activeElement)) break;
    }
    await page.keyboard.press("Enter");
    await page.getByRole("status").getByText("Copied").first().waitFor();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toMatch(/https:\/\/livery\.openlinkos\.com\/[a-z]+\.md/);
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
      () =>
        document.querySelector<HTMLIFrameElement>(".site-app[data-shown]")?.contentDocument
          ?.documentElement.dataset.mode,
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
      // The style sheet is there, and whatever the page begins with has begun.
      await page.goto(address, { waitUntil: "domcontentloaded" });
      const moving = await page.evaluate(
        () =>
          document
            .getAnimations()
            // Colours may still fade. The style leaves nothing else to a transition then.
            .filter((one) => !(one instanceof CSSTransition))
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
    expect(await page.getByText("https://livery.openlinkos.com/").count()).toBeGreaterThan(0);
    expect(await page.locator(".site-stage img").isVisible()).toBe(true);
    await context.close();
  });
});

describe("a document of Ledger on a phone", () => {
  it("has its text at the same place when only its first lines are there", async () => {
    const pieces = await serveInPieces(site.origin);
    const context = await site.visit(390, "light");
    const page = await context.newPage();
    const tops: number[] = [];
    await pieces.open(page, "/styles/docket/components/foot", {
      cut: (html) => {
        const text = html.indexOf('class="ledger-document-main"');
        const at = html.indexOf("</header>", text) + "</header>".length;
        return [html.slice(0, at), html.slice(at)];
      },
      drawn: async () => {
        const box = await page.locator(".ledger-document-main").boundingBox();
        tops.push(box?.y ?? Number.NaN);
      },
    });
    expect(tops).toHaveLength(2);
    expect(tops[0]).toBe(tops[1]);
    await context.close();
    pieces.close();
  });
});

describe("a new visitor", () => {
  /**
   * What is loaded for the first page before one scrolls or presses anything, in thousands of bytes: without which it
   * could not be read and used, and everything, with the pictures and the application in every style.
   */
  const budget = { needed: 215, all: 900 };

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
      await page.goto("/", { waitUntil: "networkidle" });
      const named = new Set(
        await page
          .locator(
            "head :is(link[rel=stylesheet], link[rel=preload], link[rel=modulepreload], script)",
          )
          .evaluateAll((all) =>
            all.map((one) => (one as HTMLScriptElement).src || (one as HTMLLinkElement).href),
          ),
      );
      const thousands = (of: (name: string) => boolean) =>
        [...sizes]
          .filter(([id]) => of(names.get(id) ?? ""))
          .reduce((sum, [, size]) => sum + size, 0) / 1000;
      const needed = thousands((name) => name === page.url() || named.has(name));
      expect(needed).toBeGreaterThan(100);
      expect(needed).toBeLessThan(budget.needed);
      expect(thousands(() => true)).toBeLessThan(budget.all);
      await context.close();
    },
  );
});
