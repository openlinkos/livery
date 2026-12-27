import { expect, test } from "@playwright/test";

test("names what needs somebody, and leads to it", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  const late = page.getByRole("link", { name: /Salt and Sail.*10 days late/ });
  await late.click();
  await expect(page).toHaveURL("/loans/2026-018");
  await expect(page.getByRole("heading", { name: "Salt and Sail" })).toBeVisible();
});

test("draws how each number came about", async ({ page }) => {
  await page.goto("/");
  const numbers = page.getByRole("group", { name: "What the chart shows" });
  await expect(numbers.getByRole("button", { name: /Objects away/ })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(
    page.getByRole("slider", {
      name: "At a borrower and On its way for each of the last 26 weeks",
    }),
  ).toBeVisible();
  await numbers.getByRole("button", { name: /Loans out/ }).click();
  await expect(
    page.getByRole("slider", { name: "Loans out for each of the last 26 weeks" }),
  ).toBeVisible();
});

test("reads the chart with the arrow keys", async ({ page }) => {
  await page.goto("/");
  const chart = page.getByRole("slider", { name: /At a borrower and On its way/ });
  await chart.focus();
  await expect(chart).toHaveAttribute("aria-valuetext", /Week of 12 Oct/);
  await page.keyboard.press("ArrowLeft");
  await expect(chart).toHaveAttribute("aria-valuetext", /Week of 5 Oct/);
});

test("leads from a borrower to its loans", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Musée du Cabotage/ }).click();
  await expect(page).toHaveURL("/loans?borrower=saint-aubrec");
  await expect(page.getByRole("table", { name: "Loans" }).getByRole("link")).toHaveText([
    "Women at Sea",
  ]);
});

test("follows what is done elsewhere", async ({ page }) => {
  await page.goto("/loans/2026-018");
  await page.getByRole("button", { name: "Record return" }).click();
  await page
    .getByRole("navigation", { name: "Functions" })
    .getByRole("link", { name: "Overview" })
    .click();
  await expect(page.getByRole("link", { name: /Reading the Stars/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Salt and Sail/ })).toHaveCount(0);
});
