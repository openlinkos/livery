import type { Page } from "playwright";
import type { Driver } from "../../../test/driver.ts";

/**
 * How the tests use this style where styles differ. What stands here works when a list is a `table`, `ul` or
 * `ol` whose rows hold a link with the name of the record, and each group is a `tbody` or a list of its own.
 * Change each entry that does not fit your pages. test/driver.ts says what each of them is for.
 */
const row = (page: Page, name: string) =>
  page
    .locator("main :is(tbody > tr, li)")
    .filter({ has: page.getByRole("link", { name, exact: true }) })
    .first();
const filters = (page: Page) => page.getByRole("button", { name: /^Filters/ });

export const driver: Driver = {
  runs: (page) =>
    page.evaluate(() =>
      [...document.querySelectorAll("main :is(tbody, ul, ol)")]
        .filter((group) => group.checkVisibility())
        .map((group) =>
          [...group.querySelectorAll(":scope > :is(tr, li)")].flatMap(
            (one) => one.querySelector("a")?.textContent?.trim() || [],
          ),
        )
        .filter((names) => names.length > 0),
    ),
  row,
  actOnRow: (page, name, action) =>
    row(page, name).getByRole("button", { name: action, exact: true }).click(),
  openFilters: async (page) => {
    if (await filters(page).isVisible()) await filters(page).click();
  },
  narrowed: (page) => filters(page),
  record: (page) => page.locator("main"),
};
