import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Served, servePreview } from "../preview/scripts/serve.ts";
import { styles } from "../preview/src/styles.ts";

let served: Served;
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());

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
});
