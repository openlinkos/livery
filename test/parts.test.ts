import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

/** The site shows each component from these addresses. */
describe.each(styles)("$name", ({ id }) => {
  const { components, own } = JSON.parse(readFileSync(`styles/${id}/style.json`, "utf8")) as Record<
    string,
    Record<string, unknown>
  >;
  const names = Object.keys({ ...components, ...own });

  it("shows every component together and each one alone", { timeout: 180_000 }, async () => {
    const context = await served.open(1440, "light");
    const page = await context.newPage();
    const wrong: string[] = [];
    let name = "all";
    page.on("pageerror", (error) => wrong.push(`${name}: ${error.message}`));
    page.on("console", (message) => {
      if (message.type() === "error") wrong.push(`${name}: ${message.text()}`);
    });

    await page.goto(`${served.origin}/view/${id}/parts`);
    await page.locator("[data-part]").first().waitFor();
    const shown = await page
      .locator("[data-part]")
      .evaluateAll((all) => all.map((one) => (one as HTMLElement).dataset.part));

    for (name of names) {
      await page.goto(`${served.origin}/view/${id}/parts/${name}`);
      await page.locator("main").first().waitFor();
      const words = await page.locator("body").evaluate((body) => {
        const seen = body.querySelector("main, [role=dialog]")?.getBoundingClientRect();
        return { size: seen ? seen.width * seen.height : 0, html: body.innerHTML.length };
      });
      if (words.size < 100 || words.html < 60) wrong.push(`${name}: nothing is seen`);
      if (!shown.includes(name) && (await page.locator(`[data-part="${name}"]`).count()) > 0)
        wrong.push(`${name}: is not at /parts`);
    }
    await context.close();
    expect(wrong).toEqual([]);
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
