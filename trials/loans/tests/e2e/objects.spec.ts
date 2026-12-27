import { expect, test } from "@playwright/test";
import { chooseFrom, namesIn } from "./help";

test("lists every object with the place where it is", async ({ page }) => {
  await page.goto("/objects");
  const table = page.getByRole("table", { name: "Objects" });
  expect(await namesIn(table)).toHaveLength(40);
  await expect(table.getByRole("row", { name: /Herring Fleet at Dusk/ })).toContainText(
    "Kunsthalle Ostermoor, Ostermoor",
  );
  await expect(table.getByRole("row", { name: /Dazzle-painted collier/ })).toContainText(
    "Packing room",
  );
  await expect(table.getByRole("row", { name: /Dry-card compass/ })).toContainText(
    "Gallery 4, case 5",
  );
});

test("filters by state and kind, and keeps both in the address", async ({ page }) => {
  await page.goto("/objects");
  await page.getByRole("button", { name: "In its place 15" }).click();
  await page.getByRole("button", { name: "Filters" }).click();
  await chooseFrom(page, "Kind", "Textile");
  await expect(page).toHaveURL("/objects?state=home&kind=textile");
  expect(await namesIn(page.getByRole("table", { name: "Objects" }))).toEqual([
    "Sweetheart pincushion",
  ]);
});

test("sorts by value", async ({ page }) => {
  await page.goto("/objects?sort=-value");
  const table = page.getByRole("table", { name: "Objects" });
  expect((await namesIn(table)).slice(0, 2)).toEqual([
    "Portolan chart of the western coasts",
    "The Elisabeth Leaving Kelmouth Roads",
  ]);
});

test("the page of an object tells its loans, the newest first", async ({ page }) => {
  await page.goto("/objects/1904-16");
  await expect(
    page.getByRole("heading", { name: "Brass sextant in a mahogany case" }),
  ).toBeVisible();
  const loans = page.getByRole("table", { name: "Loans of this object" });
  expect(await namesIn(loans)).toEqual(["Reading the Stars", "The Captain's Table"]);
  await loans.getByRole("columnheader", { name: "Begins" }).getByRole("button").click();
  expect(await namesIn(loans)).toEqual(["The Captain's Table", "Reading the Stars"]);
  await loans.getByRole("link", { name: "The Captain's Table" }).click();
  await expect(page).toHaveURL("/loans/2026-007");
});

test("an object is lent from its own page", async ({ page }) => {
  await page.goto("/objects/1951-19");
  await expect(
    page.getByText("It has not left the museum since records are kept here."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Lend this object" }).click();
  await expect(page).toHaveURL("/loans/new");
  const form = page.getByRole("dialog", { name: "New loan" });
  await expect(form.getByRole("checkbox", { name: /Tea clipper Marigold/ })).toBeChecked();
});

test("an object that is never lent says why", async ({ page }) => {
  await page.goto("/objects/1902-09");
  await expect(page.getByText("The vellum does not bear a journey.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Lend this object" })).toHaveCount(0);
});
