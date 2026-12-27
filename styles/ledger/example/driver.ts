import type { Page } from "playwright";
import type { Driver } from "../../../test/driver.ts";

/** The sheet of the list. An open object lies on a sheet over it. */
const list = (page: Page) => page.locator(".ledger-sheet:not([data-ledger-object])");
const row = (page: Page, name: string) =>
  list(page)
    .locator("tbody > tr:not(.ledger-row-detail)")
    .filter({ has: page.locator("[data-ledger-name]").getByText(name, { exact: true }) });

/** How the tests use Ledger. */
export const driver: Driver = {
  runs: async (page) => {
    const names = await list(page).locator("tbody [data-ledger-name]:visible").allInnerTexts();
    return names.length > 0 ? [names] : [];
  },
  row,
  // The actions of a row stand at its end.
  actOnRow: (page, name, action) =>
    row(page, name)
      .getByRole("button", { name: new RegExp(`^${action}`) })
      .click(),
  openFilters: (page) => page.getByRole("button", { name: /^Filters/ }).click(),
  // The button of the filters says how many are on.
  narrowed: (page) => page.getByRole("button", { name: /^Filters/ }),
  record: (page) => page.locator("[data-ledger-object]"),
  answer: (page, name, action) =>
    page
      .getByRole("listitem")
      .filter({ hasText: name })
      .getByRole("button", { name: action })
      .click(),
  unfold: (page, name) => row(page, name).getByRole("button", { name }).click(),
};
