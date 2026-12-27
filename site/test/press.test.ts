import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { kindsOf, openSite, type Site, staged, type Width } from "../scripts/browser.ts";
import { pressAll } from "../scripts/press.ts";

let site: Site;
beforeAll(async () => {
  site = await openSite();
});
afterAll(() => site.close());

describe.each([1440, 390] as Width[])("at %i", (width) => {
  it("everything that looks as if it could be pressed answers", { timeout: 300_000 }, async () => {
    const context = await site.visit(width, "light");
    const page = await context.newPage();
    const silent: string[] = [];
    let pressed = 0;
    for (const address of kindsOf()) {
      await page.goto(address);
      await staged(page);
      const { count, dead } = await pressAll(page);
      pressed += count;
      silent.push(...dead.map(({ what, why }) => `${address}: ${what}: ${why}`));
    }
    await context.close();
    expect(silent).toEqual([]);
    expect(pressed).toBeGreaterThan(1000);
  });
});
