import type { Locator, Page } from "playwright";

/**
 * What a test has to know about a style to use its example application as a person does. Everything else is
 * found by its role and its name. Each style has its driver in `example/driver.ts`.
 */
export interface Driver {
  /**
   * The names of the records in the list, from the first to the last. Records that the style keeps together
   * are a run of their own, such as those of one state, and an order by a column holds within a run.
   */
  runs: (page: Page) => Promise<string[][]>;
  /** The row of a record. */
  row: (page: Page, name: string) => Locator;
  /** Does one thing to one record of the list, by the words that the action has. */
  actOnRow: (page: Page, name: string, action: string) => Promise<void>;
  /** Brings the filters into sight, where they are not. */
  openFilters: (page: Page) => Promise<void>;
  /** What says that a filter is on, while the filters are not open. */
  narrowed: (page: Page) => Locator;
  /** The open record, without the list. */
  record: (page: Page) => Locator;
  /** Acts on something that waits, on the overview. A style without `overview.act` has none. */
  answer?: (page: Page, name: string, action: string) => Promise<void>;
  /** Shows more about a record inside the list. A style without `list.unfold` has none. */
  unfold?: (page: Page, name: string) => Promise<void>;
}
