import { expect, type Page, test } from "@playwright/test";
import { chooseDay } from "./help";

const form = (page: Page) => page.getByRole("dialog", { name: "New loan" });
const send = (page: Page) => form(page).getByRole("button", { name: "Enter loan" }).click();

test("begins in the first field, with the climate of the settings", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("link", { name: "New loan" }).click();
  await expect(page).toHaveURL("/loans/new");
  await expect(form(page).getByRole("combobox", { name: "Borrower" })).toBeFocused();
  await expect(form(page).getByRole("textbox", { name: "Lowest humidity" })).toHaveValue("45");
});

test("says what is missing, goes to the first of it, and is content as soon as it is right", async ({
  page,
}) => {
  await page.goto("/loans/new");
  await expect(form(page).getByText("Enter an address such as name@museum.example.")).toBeHidden();
  await send(page);
  for (const words of [
    "Choose who borrows.",
    "Enter an address such as name@museum.example.",
    "Enter the name of the exhibition.",
    "Choose the first day.",
    "Choose the last day.",
    "Choose at least one object.",
    "Enter the sum that the borrower insures.",
  ])
    await expect(form(page).getByText(words)).toBeVisible();
  await expect(form(page).getByRole("combobox", { name: "Borrower" })).toBeFocused();
  await form(page).getByRole("textbox", { name: "Contact e-mail" }).fill("owen@ropewalk");
  await expect(form(page).getByText("Enter an address such as name@museum.example.")).toBeVisible();
  await form(page).getByRole("textbox", { name: "Contact e-mail" }).fill("owen@ropewalk.example");
  await expect(form(page).getByText("Enter an address such as name@museum.example.")).toBeHidden();
});

test("offers only days after the notice, and wants them in order", async ({ page }) => {
  await page.goto("/loans/new");
  await page.getByRole("button", { name: "First day" }).click();
  const calendar = page.getByRole("dialog", { name: "Choose a day" });
  await expect(calendar.getByRole("button", { name: /November 10th, 2026/ })).toBeDisabled();
  await expect(calendar.getByRole("button", { name: /November 11th, 2026/ })).toBeEnabled();
  await page.keyboard.press("Escape");
  await chooseDay(page, "Last day", "2026-11-20");
  await chooseDay(page, "First day", "2026-12-07");
  await send(page);
  await expect(form(page).getByText("Choose a day after 7 Dec 2026.")).toBeVisible();
});

test("shows why an object cannot be had in the period", async ({ page }) => {
  await page.goto("/loans/new");
  const objects = form(page).getByRole("group", { name: "Objects", exact: true });
  await objects.getByRole("searchbox", { name: "Search objects" }).fill("herring");
  await objects.getByRole("checkbox", { name: /Herring Fleet at Dusk/ }).click();
  await chooseDay(page, "First day", "2026-11-16");
  await chooseDay(page, "Last day", "2027-02-14");
  await send(page);
  await expect(
    objects.getByText("Take out what is not free: Herring Fleet at Dusk."),
  ).toBeVisible();
  await objects.getByRole("checkbox", { name: /Herring Fleet at Dusk/ }).click();
  await expect(objects.getByRole("checkbox", { name: /Herring Fleet at Dusk/ })).toHaveCount(0);
  await expect(objects.getByText("Colour on the Quay, until 17 Jan 2027")).toBeVisible();
});

test("enters a loan, which then stands in the list, and takes it back", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("link", { name: "New loan" }).click();
  await form(page).getByRole("combobox", { name: "Borrower" }).fill("ropewalk");
  await page.getByRole("option", { name: /The Ropewalk/ }).click();
  await expect(form(page).getByRole("textbox", { name: "Contact e-mail" })).toHaveValue(
    "owen@ropewalk.example",
  );
  await form(page).getByRole("textbox", { name: "Exhibition" }).fill("Ships in Bottles");
  await chooseDay(page, "First day", "2026-11-16");
  await chooseDay(page, "Last day", "2027-02-14");
  await form(page)
    .getByRole("checkbox", { name: /Tea clipper Marigold/ })
    .click();
  await expect(form(page).getByText("1 object, valued at €2,400")).toBeVisible();
  await form(page).getByRole("textbox", { name: "Insured for" }).fill("2000");
  await send(page);
  await expect(
    form(page).getByText("Enter €2,400 or more, the value of the objects."),
  ).toBeVisible();
  await form(page).getByRole("textbox", { name: "Insured for" }).fill("3000");
  await form(page).getByRole("textbox", { name: "Notes" }).fill("Upright.");
  await send(page);
  await expect(form(page)).toBeHidden();
  await expect(page).toHaveURL("/loans");
  await expect(page.getByRole("button", { name: "Requested 5" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ships in Bottles" })).toHaveAttribute(
    "href",
    "/loans/2026-050",
  );
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("link", { name: "Ships in Bottles" })).toHaveCount(0);
});

test("asks before it throws away what was typed", async ({ page }) => {
  await page.goto("/loans/new");
  await form(page).getByRole("textbox", { name: "Exhibition" }).fill("Knots");
  await page.keyboard.press("Escape");
  const question = page.getByRole("alertdialog", { name: "Discard this loan?" });
  await question.getByRole("button", { name: "Keep editing" }).click();
  await expect(form(page).getByRole("textbox", { name: "Exhibition" })).toHaveValue("Knots");
  await form(page).getByRole("button", { name: "Cancel" }).last().click();
  await question.getByRole("button", { name: "Discard loan" }).click();
  await expect(page).toHaveURL("/loans");
  await page.getByRole("link", { name: "New loan" }).click();
  await expect(form(page).getByRole("textbox", { name: "Exhibition" })).toHaveValue("");
});

test("closes at once when nothing was typed", async ({ page }) => {
  await page.goto("/loans/new");
  await expect(form(page).getByRole("combobox", { name: "Borrower" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(form(page)).toBeHidden();
  await expect(page).toHaveURL("/loans");
});

test("keeps what was typed when it is left with the back button", async ({ page }) => {
  await page.goto("/loans");
  await page.getByRole("link", { name: "New loan" }).click();
  await form(page).getByRole("textbox", { name: "Exhibition" }).fill("Knots");
  await page.goBack();
  await expect(form(page)).toBeHidden();
  await page.goForward();
  await expect(form(page).getByRole("textbox", { name: "Exhibition" })).toHaveValue("Knots");
});
