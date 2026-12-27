import type { Page } from "playwright";
import type { Driver } from "../../../test/driver.ts";

const row = (page: Page, name: string) =>
  page
    .locator(".docket-row")
    .filter({ has: page.locator(".docket-name > b").getByText(name, { exact: true }) });
/** Between a phone and a desk the filters lie behind a button, and on a desk they are in the foot. */
const button = (page: Page) => page.getByRole("button", { name: /^Filters/ });

/** How the tests use Docket. */
export const driver: Driver = {
  // Each group is a run, in the list and in the column beside an open matter.
  runs: (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll("[data-docket-list] :is(tbody, section)")]
        .filter((group) => group.checkVisibility())
        .map((group) =>
          [...group.querySelectorAll(".docket-name > b, li > a > b")].map(
            (name) =>
              (
                name.querySelector("a") ??
                [...name.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) ??
                name
              ).textContent?.trim() ?? "",
          ),
        )
        .filter((names) => names.length > 0),
    ),
  row,
  // A row has no buttons: it is ticked, and what can be done with it comes to stand in the foot.
  actOnRow: async (page, name, action) => {
    await page.getByRole("checkbox", { name, exact: true }).click();
    await page.getByRole("toolbar").getByRole("button", { name: action }).click();
  },
  openFilters: async (page) => {
    if (await button(page).isVisible()) await button(page).click();
  },
  // The button says how many are on, and a filter in the foot says which.
  narrowed: (page) =>
    button(page)
      .or(page.getByRole("combobox", { name: /Field/ }))
      .first(),
  // The matter is chosen first, and its answers are in the foot.
  answer: async (page, name, action) => {
    await page.locator("main").getByRole("button", { name }).first().click();
    await page.getByRole("button", { name: action }).click();
  },
  record: (page) => page.locator("[data-docket-case]"),
};
