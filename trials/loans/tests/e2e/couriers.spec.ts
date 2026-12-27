import { expect, test } from "@playwright/test";

test("is empty, says so, and takes the first one", async ({ page }) => {
  await page.goto("/couriers");
  await expect(page.getByText("No couriers yet")).toBeVisible();
  await page.getByRole("link", { name: "Add courier" }).click();
  await expect(page).toHaveURL("/couriers/new");
  const form = page.getByRole("dialog", { name: "Add courier" });
  await form.getByRole("button", { name: "Add courier" }).click();
  await expect(form.getByText("Enter the name.")).toBeVisible();
  await form.getByRole("textbox", { name: "Name" }).fill("Joost Bakker");
  await form.getByRole("textbox", { name: "E-mail" }).fill("joost@zeehuis.example");
  await form.getByRole("radio", { name: "By sea" }).click();
  await form.getByRole("button", { name: "Add courier" }).click();
  await expect(page).toHaveURL("/couriers");
  await expect(page.getByText("No couriers yet")).toBeHidden();
  const row = page
    .getByRole("table", { name: "Couriers" })
    .getByRole("row", { name: /Joost Bakker/ });
  await expect(row).toContainText("By sea");
  await expect(row.getByRole("cell", { name: "–" })).toBeVisible();

  await page.getByRole("button", { name: "Remove Joost Bakker" }).click();
  await expect(page.getByText("No couriers yet")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(row).toBeVisible();
});
