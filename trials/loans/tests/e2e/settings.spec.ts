import { expect, test } from "@playwright/test";

test("saves two groups together, takes it back, and a new loan follows", async ({ page }) => {
  await page.goto("/settings");
  const save = page.getByRole("button", { name: "Save" });
  await expect(save).toBeDisabled();
  await page.getByRole("textbox", { name: "Notice before it begins" }).fill("7");
  await page.getByRole("textbox", { name: "Highest humidity" }).fill("60");
  await save.click();
  await expect(page.getByText("Settings saved")).toBeVisible();
  await expect(save).toBeDisabled();

  const functions = page.getByRole("navigation", { name: "Functions" });
  await functions.getByRole("link", { name: /Lending/ }).click();
  await page.getByRole("link", { name: "New loan" }).click();
  await expect(page.getByRole("textbox", { name: "Highest humidity" })).toHaveValue("60");
  await page.getByRole("button", { name: "First day" }).click();
  await expect(page.getByRole("button", { name: /October 21st, 2026/ })).toBeEnabled();
});

test("undoes what is not saved, and what was", async ({ page }) => {
  await page.goto("/settings");
  const longest = page.getByRole("textbox", { name: "Longest loan" });
  await longest.fill("24");
  await page.getByRole("button", { name: "Undo changes" }).click();
  await expect(longest).toHaveValue("12");
  await longest.fill("18");
  await page.getByRole("button", { name: "Save" }).click();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(longest).toHaveValue("12");
});

test("does not save what makes no sense", async ({ page }) => {
  await page.goto("/settings");
  const highest = page.getByRole("textbox", { name: "Highest temperature" });
  await highest.fill("10");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Enter more than 18 °C.")).toBeVisible();
  await expect(highest).toBeFocused();
  await highest.fill("20");
  await expect(page.getByText("Enter more than 18 °C.")).toBeHidden();
});

test("a switch is a setting like the others", async ({ page }) => {
  await page.goto("/settings");
  const weekly = page.getByRole("switch", { name: "Send every handler a list on Mondays" });
  await expect(weekly).not.toBeChecked();
  await weekly.click();
  await expect(page.getByRole("button", { name: "Save" })).toBeEnabled();
});
