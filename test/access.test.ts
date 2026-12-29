import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Served, servePreview, settled } from "../preview/scripts/serve.ts";
import { styles } from "./styles.ts";

let served: Served;
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());

/**
 * What a first real application missed, and what no rule of axe finds. A name begins with the address, because
 * `pnpm progress` tries it as soon as that page is drawn.
 */
describe.each(styles)("$name", ({ id }) => {
  const open = async (address: string) => {
    const context = await served.open(1440, "light");
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.goto(`${served.origin}/view/${id}${address}`);
    await settled(page);
    return page;
  };

  it("at /settings: names each choice by its own words, also inside a field", async () => {
    const page = await open("/settings");
    for (const name of ["Celsius", "Fahrenheit", "Knots"])
      await page.getByRole("radio", { name, exact: true }).waitFor();
    await page.context().close();
  });

  it("at /experiments: keeps the focus in the page when what had it is gone", async () => {
    const page = await open("/experiments");
    await page.getByRole("checkbox", { name: /Ozone column/ }).focus();
    await page.keyboard.press("Space");
    // What acts on the ticked ones is in a toolbar. A row may have a button of the same name for itself.
    const pause = page.getByRole("toolbar").getByRole("button", { name: "Pause", exact: true });
    await pause.focus();
    await page.keyboard.press("Enter");
    await pause.waitFor({ state: "detached" });
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.activeElement?.closest("main")
            ? "in the page"
            : "lost when the button went away",
        ),
      )
      .toBe("in the page");
    await page.context().close();
  });

  it("at /experiments/new: opens the calendar at the present day, which says that it is today", async () => {
    const page = await open("/experiments/new");
    await page.getByRole("button", { name: /^Starts/ }).click();
    await page
      .getByRole("button", { name: /^Today, Saturday, November 14th, 2026/ })
      .last()
      .waitFor();
    await page.context().close();
  });
});
