import { expect, test } from "@playwright/test";
import { chooseFrom } from "./help";

test("says how a loan stands, what it holds and what happened", async ({ page }) => {
  await page.goto("/loans/2026-012");
  await expect(page).toHaveTitle("Two Centuries of Rescue – Loans");
  await expect(page.getByRole("heading", { name: "Two Centuries of Rescue" })).toBeVisible();
  await expect(page.getByRole("link", { name: "ncostello@ballyrone.example" })).toHaveAttribute(
    "href",
    "mailto:ncostello@ballyrone.example",
  );
  await expect(
    page.getByRole("slider", { name: "Last 26 weeks: 24 away in order, 2 outside the limits" }),
  ).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Objects of this loan" }).getByRole("link"),
  ).toHaveText(["Lifeboat Charlotte Gray, model", "Album of the lightship crews"]);
  await expect(
    page.getByRole("list", { name: "Course of the loan" }).getByRole("listitem", { name: /.*/ }),
  ).toHaveCount(6);
  await expect(page.getByText("Left the museum")).toBeVisible();
});

test("the whole of a report unfolds under its row", async ({ page }) => {
  await page.goto("/loans/2026-012");
  const reports = page.getByRole("table", { name: "Condition reports" });
  const button = reports.getByRole("button", {
    name: "Report on Lifeboat Charlotte Gray, model, on arrival",
  });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(reports.getByRole("paragraph")).toHaveText(/One oar broken at the blade/);
});

test("a request goes its whole way", async ({ page }) => {
  await page.goto("/loans/2026-049");
  for (const [press, state] of [
    ["Approve", "Approved"],
    ["Record packing", "Packed"],
    ["Record departure", "On its way"],
    ["Record arrival", "On display"],
    ["Record return", "Returned"],
  ] as const) {
    await page.getByRole("button", { name: press, exact: true }).click();
    await expect(page.getByRole("button", { name: press, exact: true })).toBeHidden();
    await expect(page.getByRole("article").getByText(state, { exact: true }).first()).toBeVisible();
  }
  await expect(page.getByRole("button", { name: /Record|Approve/ })).toHaveCount(0);
});

test("a step is taken back from its message", async ({ page }) => {
  await page.goto("/loans/2026-018");
  await page.getByRole("button", { name: "Record return" }).click();
  await expect(page.getByText("Salt and Sail: returned")).toBeVisible();
  await expect(page.getByText("10 days late").last()).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("button", { name: "Record return" })).toBeVisible();
});

test("cancelling asks first, and names the loan", async ({ page }) => {
  await page.goto("/loans/2026-041");
  const cancel = async () => {
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Cancel loan" }).click();
  };
  await cancel();
  const question = page.getByRole("alertdialog", { name: "Cancel Dazzle?" });
  await question.getByRole("button", { name: "Keep loan" }).click();
  await expect(question).toBeHidden();
  await expect(page.getByRole("button", { name: "Record departure" })).toBeVisible();
  await cancel();
  await question.getByRole("button", { name: "Cancel loan" }).click();
  await expect(page.getByText("Dazzle cancelled")).toBeVisible();
  await expect(page.getByRole("button", { name: "Record departure" })).toBeHidden();
  await page.getByRole("link", { name: "Loans", exact: true }).last().click();
  await expect(page.getByRole("button", { name: "Packed 1" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Dazzle" })).toHaveCount(0);
});

test("a loan whose objects are away cannot be cancelled", async ({ page }) => {
  await page.goto("/loans/2026-036");
  await page.getByRole("button", { name: "More actions" }).click();
  await expect(page.getByRole("menuitem", { name: "Cancel loan" })).toBeDisabled();
});

test("a report of a change needs a remark", async ({ page }) => {
  await page.goto("/loans/2026-033");
  await page.getByRole("button", { name: "Add report" }).click();
  const form = page.getByRole("dialog", { name: "Add report" });
  await chooseFrom(page, "Object", "Hand-cranked fog signal");
  await form.getByRole("radio", { name: "Damaged" }).click();
  await form.getByRole("button", { name: "Add report" }).click();
  await expect(form.getByText("Say what has changed, and where.")).toBeVisible();
  await expect(form.getByRole("textbox", { name: "Remark" })).toBeFocused();
  await form.getByRole("textbox", { name: "Remark" }).fill("The crank is bent.");
  await form.getByRole("button", { name: "Add report" }).click();
  await expect(form).toBeHidden();
  const first = page.getByRole("table", { name: "Condition reports" }).getByRole("row").nth(1);
  await expect(first).toContainText("Hand-cranked fog signal");
  await expect(first).toContainText("Damaged");
});

test("a number that does not exist says so and leads to the list", async ({ page }) => {
  await page.goto("/loans/2026-999");
  await expect(page.getByRole("heading", { name: "Loan not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to the loans" }).click();
  await expect(page).toHaveURL("/loans");
});

test("an object of the loan opens at its top, and back leads to the loan", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/loans/2026-029");
  await page.getByRole("link", { name: "Harbour plan of Vlierhaven" }).click();
  await expect(page).toHaveURL("/objects/1949-08");
  await expect(page.getByRole("heading", { name: "Harbour plan of Vlierhaven" })).toBeInViewport();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "Small Ships" })).toBeVisible();
});
