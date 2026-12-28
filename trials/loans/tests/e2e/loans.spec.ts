import { expect, test } from "@playwright/test";
import { chooseFrom, namesIn } from "./help";

const table = "Loans";

test("shows what is wrong first", async ({ page }) => {
  await page.goto("/loans");
  const names = await namesIn(page.getByRole("table", { name: table }));
  expect(names).toHaveLength(23);
  expect(names.slice(0, 3)).toEqual(["Salt and Sail", "Reading the Stars", "Mapping the Flats"]);
});

test("a count filters the list, and a second press shows everything", async ({ page }) => {
  await page.goto("/loans");
  const count = page.getByRole("button", { name: "Requested 4" });
  await count.click();
  await expect(page).toHaveURL("/loans?state=requested");
  await expect(count).toHaveAttribute("aria-pressed", "true");
  expect(await namesIn(page.getByRole("table", { name: table }))).toHaveLength(4);
  await count.click();
  await expect(page).toHaveURL("/loans");
  expect(await namesIn(page.getByRole("table", { name: table }))).toHaveLength(23);
});

test("searches while one types, and leads back when nothing is found", async ({ page }) => {
  await page.goto("/loans");
  const search = page.getByRole("searchbox", { name: "Search loans" });
  await search.fill("skerrow");
  await expect(page).toHaveURL("/loans?q=skerrow");
  await expect(page.getByRole("button", { name: "Late 1" })).toBeVisible();
  expect(await namesIn(page.getByRole("table", { name: table }))).toEqual([
    "Salt and Sail",
    "Storm Warning",
  ]);
  await search.fill("submarine");
  await expect(page.getByText("No loan matches")).toBeVisible();
  await expect(page.getByRole("button", { name: "Late 0" })).toBeVisible();
  await page.getByRole("button", { name: "Show all loans" }).click();
  await expect(search).toHaveValue("");
  await expect(page).toHaveURL("/loans");
});

test("the filters stand in the address and add up", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("button", { name: "Filters" }).click();
  await chooseFrom(page, "Handled by", "Tobias Renn");
  await expect(page).toHaveURL("/loans?staff=tobias");
  await chooseFrom(page, "Borrower", "Zeehuis Vlierhaven");
  await expect(page).toHaveURL("/loans?staff=tobias&borrower=vlierhaven");
  await page.keyboard.press("Escape");
  expect(await namesIn(page.getByRole("table", { name: table }))).toEqual(["Small Ships"]);
  await page.getByRole("button", { name: "Filters 2" }).click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL("/loans");
});

test("cancelled loans are shown when they are asked for", async ({ page }) => {
  await page.goto("/loans?q=deep+water");
  await expect(page.getByText("No loan matches")).toBeVisible();
  await page.getByRole("button", { name: "Filters" }).click();
  await page.getByRole("checkbox", { name: "Show cancelled loans" }).click();
  await expect(page.getByRole("link", { name: "Deep Water" })).toBeVisible();
});

test("sorts by a column, keeps it in the address and goes back to the usual order", async ({
  page,
}) => {
  await page.goto("/loans");
  const loans = page.getByRole("table", { name: table });
  const head = loans.getByRole("columnheader", { name: "Insured for" });
  await head.getByRole("button").click();
  await expect(page).toHaveURL("/loans?sort=insured");
  await expect(head).toHaveAttribute("aria-sort", "ascending");
  expect((await namesIn(loans))[0]).toBe("Rope, Tar and Canvas");
  await head.getByRole("button").click();
  await expect(page).toHaveURL("/loans?sort=-insured");
  expect((await namesIn(loans))[0]).toBe("Harbour Light");
  await head.getByRole("button").click();
  await expect(page).toHaveURL("/loans");
  expect((await namesIn(loans))[0]).toBe("Salt and Sail");
});

test("an address with filters and sorting opens as it was", async ({ page }) => {
  await page.goto("/loans?state=on-display&staff=tobias&sort=-ends");
  await expect(page.getByRole("button", { name: "On display 1" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("button", { name: "Filters 1" })).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Ends" })).toHaveAttribute(
    "aria-sort",
    "descending",
  );
  expect(await namesIn(page.getByRole("table", { name: table }))).toEqual(["Small Ships"]);
});

test("back and forward go through the filters and the loan", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("button", { name: "Late 2" }).click();
  await page.getByRole("link", { name: "Reading the Stars" }).click();
  await expect(page).toHaveURL("/loans/2026-022");
  await expect(page.getByRole("heading", { name: "Reading the Stars" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL("/loans?state=late");
  await expect(page.getByRole("heading", { name: "Reading the Stars" })).toBeHidden();
  expect(await namesIn(page.getByRole("table", { name: table }))).toHaveLength(2);
  await page.goBack();
  await expect(page.getByRole("button", { name: "Late 2" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  await page.goForward();
  await page.goForward();
  await expect(page.getByRole("heading", { name: "Reading the Stars" })).toBeVisible();
});

test("the list keeps its filter under a loan", async ({ page }) => {
  await page.goto("/loans?state=requested&sort=ends");
  await page.getByRole("link", { name: "Launch Day" }).click();
  await page.getByRole("link", { name: "Loans", exact: true }).last().click();
  await expect(page).toHaveURL("/loans?state=requested&sort=ends");
});

test("a press anywhere in a row opens the loan", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("cell", { name: "€71,000" }).click();
  await expect(page).toHaveURL("/loans/2026-018");
});

test("approves the ticked requests at once, and takes it back", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("checkbox", { name: "Tick Mapping the Flats" }).click();
  await page.getByRole("checkbox", { name: "Tick Storm Warning" }).click();
  await page.getByRole("checkbox", { name: "Tick Salt and Sail" }).click();
  const bar = page.getByRole("toolbar", { name: "loans ticked" });
  await expect(bar).toContainText("3 loans ticked");
  await bar.getByRole("button", { name: "Approve 2 requested" }).click();
  await expect(page.getByRole("button", { name: "Requested 2" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Approved 5" })).toBeVisible();
  await expect(bar).toBeHidden();
  await expect(page.getByText("2 loans approved")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Requested 4" })).toBeVisible();
});

test("offers to approve only when a request is ticked", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("checkbox", { name: "Tick Salt and Sail" }).click();
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Untick all" }).click();
  await expect(page.getByRole("toolbar")).toBeHidden();
});

test("hands the ticked loans over to somebody else", async ({ page }) => {
  await page.goto("/loans?state=late");
  await page.getByRole("checkbox", { name: "Tick all loans" }).click();
  await page.getByRole("button", { name: "Hand over" }).click();
  await page.getByRole("menuitem", { name: /Maud Okafor/ }).click();
  await expect(page.getByRole("cell", { name: "Maud Okafor" })).toHaveCount(2);
  await expect(page.getByText("2 loans handed over to Maud Okafor")).toBeVisible();
});

test("goes from name to name with the arrow keys, and to the search with a slash", async ({
  page,
}) => {
  await page.goto("/loans");
  await page.getByRole("link", { name: "Salt and Sail" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("link", { name: "Reading the Stars" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/loans/2026-022");
  await page.goBack();
  await expect(page.getByRole("link", { name: "Reading the Stars" })).toBeFocused();
  await page.keyboard.press("/");
  await expect(page.getByRole("searchbox", { name: "Search loans" })).toBeFocused();
});
