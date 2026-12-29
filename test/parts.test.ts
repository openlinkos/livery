import { readFileSync } from "node:fs";
import type { Page } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { wrongParts } from "../preview/scripts/parts.ts";
import { type Served, servePreview } from "../preview/scripts/serve.ts";
import { styles } from "../preview/src/styles.ts";

let served: Served;
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());

/** What draws values side by side, and the element that answers to a finger. */
const drawings: Record<string, [part: string, element: string][]> = {
  ledger: [
    ["line-chart", ".ledger-plot"],
    ["bar-chart", ".ledger-plot"],
    ["heartbeat", ".ledger-beats"],
    ["band", ".ledger-band-bars"],
  ],
  docket: [
    ["line-chart", ".docket-chart-pointer"],
    ["bar-chart", ".docket-chart-pointer"],
    ["silhouette", ".docket-silhouette"],
  ],
};

/**
 * The name of a row at /parts/table that opens a dialog of the same name. The rows are tried from the last one up,
 * because the test goes to the row above it and back.
 */
async function opening(page: Page): Promise<string> {
  const buttons = page.locator(
    "tbody tr button:not([role], [aria-haspopup], [aria-label], [aria-pressed])",
  );
  await page.locator("tbody tr").first().waitFor();
  for (const button of (await buttons.all()).reverse()) {
    const [, name = ""] = /^- button "(.+?)"/.exec(await button.ariaSnapshot()) ?? [];
    if (!name) continue;
    await button.click();
    const dialog = page.getByRole("dialog", { name });
    const isOpen = await dialog.waitFor({ timeout: 1000 }).then(
      () => true,
      () => false,
    );
    if (!isOpen) continue;
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    return name;
  }
  throw new Error(
    "No row at /parts/table opens a dialog that has the name of the row. spec/style.md says under The example what the table there needs.",
  );
}

/** The site shows each component from these addresses. */
describe.each(styles)("$name", ({ id }) => {
  const { components, own } = JSON.parse(readFileSync(`styles/${id}/style.json`, "utf8")) as Record<
    string,
    Record<string, unknown>
  >;
  const names = Object.keys({ ...components, ...own });

  it("shows every component together and each one alone", { timeout: 180_000 }, async () => {
    expect(await wrongParts(served, id, names)).toEqual([]);
  });

  it("opens a row that has no address, by pointer and by keyboard, and gives the focus back to it", async () => {
    const context = await served.open(1440, "light");
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`${served.origin}/view/${id}/parts/table`);
    const name = await opening(page);
    const button = page.getByRole("button", { name, exact: true });
    const row = page.getByRole("row").filter({ has: button });
    const dialog = page.getByRole("dialog", { name });
    const focused = () => button.evaluate((one) => one === document.activeElement);

    const closes = async () => {
      await dialog.waitFor();
      const within = () => dialog.evaluate((one) => one.contains(document.activeElement));
      await expect.poll(within).toBe(true);
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      await expect.poll(focused).toBe(true);
    };

    // At the end of the row, where words stand that cannot be pressed themselves.
    await row
      .getByRole("cell")
      .filter({ hasText: /\S/, hasNot: page.locator("button, a, input, [role=checkbox]") })
      .last()
      .click();
    await closes();

    // The arrow keys go over it as over the names that are links.
    await page.keyboard.press("ArrowUp");
    expect(await focused()).toBe(false);
    await page.keyboard.press("ArrowDown");
    expect(await focused()).toBe(true);
    await page.keyboard.press("Enter");
    await closes();
    await context.close();
  });

  it("keeps the names over a list on a phone when it can be ticked and not sorted", async () => {
    const context = await served.open(390, "light");
    const page = await context.newPage();
    await page.goto(`${served.origin}/view/${id}/parts/table`);
    const head = page
      .locator("thead")
      .filter({ has: page.getByRole("checkbox") })
      .last();
    await head.waitFor({ timeout: 5000 }).catch(() => {
      throw new Error(
        "No table at /parts/table has a box in its head that ticks every row. spec/style.md says under The example what the table there needs.",
      );
    });
    // In Docket the columns of the sample can be sorted. Here they are as if they could not.
    await head.evaluate((one) => {
      for (const button of one.querySelectorAll("th button:not([role=checkbox])"))
        button.replaceWith(button.textContent ?? "");
    });
    const tick = await head.getByRole("checkbox").boundingBox();
    const box = await head.boundingBox();
    if (!tick || !box) throw new Error("The head is not drawn.");
    expect(box.y).toBeLessThanOrEqual(tick.y);
    expect(box.y + box.height).toBeGreaterThanOrEqual(tick.y + tick.height);
    if (process.env.LIVERY_PICTURES)
      await page.screenshot({
        path: `${process.env.LIVERY_PICTURES}/head-${id}.png`,
        fullPage: true,
      });
    await context.close();
  });

  it("shows the value that a finger taps or is drawn over, until something else is tapped", async () => {
    const context = await served.open(390, "light");
    const page = await context.newPage();
    const touch = await context.newCDPSession(page);
    const seen = () => page.evaluate(() => document.body.innerHTML);
    for (const [part, element] of drawings[id] ?? []) {
      await page.goto(`${served.origin}/view/${id}/parts/${part}`);
      const drawing = page.locator(element).first();
      await drawing.waitFor();
      await page.waitForTimeout(200);
      const box = await drawing.boundingBox();
      if (!box) throw new Error(`${part} is not drawn.`);
      const [y, at] = [box.y + box.height / 2, (share: number) => box.x + box.width * share];
      const nothing = await seen();

      await page.touchscreen.tap(at(0.3), y);
      await page.waitForTimeout(300);
      const tapped = await seen();
      expect(tapped, `${part}, tapped`).not.toBe(nothing);

      const move = (type: "touchStart" | "touchMove" | "touchEnd", share?: number) =>
        touch.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: share === undefined ? [] : [{ x: at(share), y }],
        });
      await move("touchStart", 0.4);
      for (const share of [0.5, 0.6, 0.7]) await move("touchMove", share);
      await move("touchEnd");
      await page.waitForTimeout(300);
      const drawn = await seen();
      expect(drawn, `${part}, drawn over`).not.toBe(tapped);
      expect(drawn, `${part}, drawn over`).not.toBe(nothing);

      await page.touchscreen.tap(at(0.5), box.y > 60 ? 12 : box.y + box.height + 40);
      await expect.poll(seen, { message: `${part}, left` }).toBe(nothing);
    }
    await context.close();
  });
});
