import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** The page, or the form that covers it. */
const shown = (page: Page) =>
  expect(page.getByRole("main").or(page.getByRole("dialog"))).toBeVisible();

const screens = [
  "/",
  "/loans",
  "/loans/2026-018",
  "/loans/2026-049",
  "/loans/new",
  "/objects",
  "/objects/1904-16",
  "/settings",
  "/couriers",
  "/nowhere",
];

test("an unknown address says so and leads on", async ({ page }) => {
  await page.goto("/nowhere/at/all");
  await expect(page).toHaveTitle("Page not found – Loans");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await page.getByRole("link", { name: "Go to the overview" }).click();
  await expect(page).toHaveURL("/");
});

test("light and dark follow the system until somebody chooses", async ({ page }) => {
  const scheme = () => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);
  const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await ground();
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await ground()).not.toBe(light);
  await page.getByRole("button", { name: "Account" }).click();
  const colours = page.getByRole("radiogroup", { name: "Colours" });
  await expect(colours.getByRole("radio", { name: "System" })).toBeChecked();
  await colours.getByRole("radio", { name: "Light" }).click();
  await expect.poll(scheme).toBe("light");
  await page.reload();
  expect(await scheme()).toBe("light");
  expect(await ground()).toBe(light);
});

test("finds a loan by typing, from everywhere", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+k");
  const search = page.getByRole("dialog", { name: "Search" });
  await search.getByRole("combobox").fill("skerrow");
  await expect(search.getByRole("option", { name: /Salt and Sail/ })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/(loans|objects)\//);
});

test("the focus goes with the person", async ({ page }) => {
  await page.goto("/loans/2026-029");
  await page.getByRole("link", { name: "Harbour plan of Vlierhaven" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Harbour plan of Vlierhaven" })).toBeVisible();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Objects" })).toBeFocused();
});

test("the focus is kept when what was pressed is gone", async ({ page }) => {
  const inPage = () =>
    expect
      .poll(() => page.evaluate(() => document.activeElement?.closest("main") !== null))
      .toBe(true);
  await page.goto("/loans/2026-018");
  await page.getByRole("button", { name: "Record return" }).press("Enter");
  await expect(page.getByRole("button", { name: "Record return" })).toBeHidden();
  await inPage();
  await page.goto("/loans");
  await page.getByRole("checkbox", { name: "Tick Storm Warning" }).press("Space");
  await page.getByRole("button", { name: "Untick all" }).press("Enter");
  await expect(page.getByRole("toolbar")).toBeHidden();
  await inPage();
});

for (const width of [390, 1440])
  test(`nothing goes past the edge at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    for (const screen of screens) {
      await page.goto(screen);
      await shown(page);
      const over = await page.evaluate(() => {
        const past = (one: Element) => one.scrollWidth > one.clientWidth + 1;
        const page = document.documentElement;
        const scrollers = [...document.querySelectorAll("body *")].filter(
          (one) => getComputedStyle(one).overflowX === "auto",
        );
        return [page, ...scrollers].filter(past).map((one) => one.outerHTML.slice(0, 80));
      });
      expect(over, screen).toEqual([]);
    }
  });

for (const mode of ["light", "dark"] as const)
  test(`axe finds nothing in ${mode}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    const found: string[] = [];
    for (const screen of screens) {
      await page.goto(screen);
      await shown(page);
      await page.waitForTimeout(100);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      for (const one of violations)
        found.push(
          `${screen} ${one.id}: ${one.nodes
            .map((node) => node.target.join(" "))
            .slice(0, 4)
            .join(" | ")}`,
        );
    }
    expect(found).toEqual([]);
  });

test("reports nothing to the console on the way through the application", async ({ page }) => {
  const said: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning") said.push(message.text());
  });
  page.on("pageerror", (error) => said.push(error.message));
  await page.goto("/loans");
  await page.getByRole("link", { name: "Salt and Sail" }).click();
  const functions = page.getByRole("navigation", { name: "Functions" });
  await functions.getByRole("link", { name: "Collection" }).click();
  await page.getByRole("link", { name: "Dry-card compass" }).click();
  await functions.getByRole("link", { name: "Settings" }).click();
  await functions.getByRole("link", { name: "Overview" }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  expect(said).toEqual([]);
});
