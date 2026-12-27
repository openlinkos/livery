import { expect, type Locator, type Page } from "@playwright/test";

const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** Chooses a day such as "2026-11-16" in the calendar of a field. */
export async function chooseDay(page: Page, field: string, day: string) {
  const [year, month, date] = day.split("-").map(Number) as [number, number, number];
  await page.getByRole("button", { name: field }).click();
  const calendar = page.getByRole("dialog", { name: "Choose a day" });
  const wanted = `${months[month - 1]} ${year}`;
  for (let turn = 0; turn < 24; turn += 1) {
    if (await calendar.getByRole("grid", { name: wanted }).isVisible()) break;
    await calendar.getByRole("button", { name: "Go to the Next Month" }).click();
  }
  await calendar
    .getByRole("button", { name: new RegExp(`${months[month - 1]} ${date}(st|nd|rd|th), ${year}`) })
    .click();
  await expect(calendar).toBeHidden();
}

/** The names in the first column of a table, from the first row to the last. */
export async function namesIn(table: Locator) {
  await expect(table.getByRole("row").nth(1)).toBeVisible();
  const rows = await table.getByRole("row").all();
  const names: string[] = [];
  for (const row of rows.slice(1))
    names.push((await row.getByRole("link").first().textContent()) ?? "");
  return names;
}

export const chooseFrom = async (page: Page, field: string, option: string) => {
  await page.getByRole("combobox", { name: field }).click();
  await page.getByRole("option", { name: option }).click();
};
