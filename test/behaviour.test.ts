import type { Page } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  type Mode,
  type Served,
  servePreview,
  settled,
  type Width,
} from "../preview/scripts/serve.ts";
import { styles } from "../preview/src/styles.ts";

let served: Served;
const pages: Page[] = [];
beforeAll(async () => {
  served = await servePreview();
});
afterAll(() => served.close());
afterEach(async () => {
  for (const page of pages.splice(0)) await page.context().close();
});

async function show(
  address: string,
  width: Width = 1440,
  mode: Mode = "light",
  still = true,
): Promise<Page> {
  const context = await served.open(width, mode, still ? {} : { reducedMotion: "no-preference" });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  pages.push(page);
  await page.goto(`${served.origin}${address}`);
  if (address.startsWith("/view/")) await settled(page);
  return page;
}
const rows = (page: Page) =>
  page
    .getByRole("table", { name: "Experiments" })
    .getByRole("row")
    .count()
    .then((all) => all - 1);

describe("Ledger: a list", () => {
  it("is filtered by its counts, and a second press shows all of it", async () => {
    const page = await show("/view/ledger/experiments");
    expect(await rows(page)).toBe(18);
    const paused = page.getByRole("button", { name: /^Paused/ });
    await paused.click();
    expect(await paused.getAttribute("aria-pressed")).toBe("true");
    expect(await rows(page)).toBe(2);
    expect(page.url()).toContain("state=paused");
    await paused.click();
    expect(await rows(page)).toBe(18);
  });

  it("is searched from the keyboard, and says when nothing matches", async () => {
    const page = await show("/view/ledger/experiments");
    await page.keyboard.press("/");
    await page.keyboard.type("weather");
    expect(await rows(page)).toBe(3);
    await page.keyboard.type(" on mars");
    await page.getByText("No experiments match").waitFor();
    await page.getByRole("button", { name: "Clear" }).click();
    expect(await rows(page)).toBe(18);
  });

  it("is ordered by a column, and the arrow keys go from name to name", async () => {
    const page = await show("/view/ledger/experiments");
    const names = () => page.locator("[data-ledger-step]").allInnerTexts();
    await page.getByRole("button", { name: "Name", exact: true }).click();
    const sorted = await names();
    expect(sorted).toEqual([...sorted].sort((one, other) => one.localeCompare(other)));
    await page.locator("[data-ledger-step]").first().focus();
    await page.keyboard.press("ArrowDown");
    expect(await page.evaluate(() => document.activeElement?.textContent)).toBe(sorted[1]);
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: sorted[1] }).waitFor();
  });

  it("does something with the ticked rows, and moves nothing for it", async () => {
    const page = await show("/view/ledger/experiments");
    const top = () => page.locator("tbody > tr").nth(1).boundingBox();
    const before = await top();
    await page.getByRole("checkbox", { name: "Ozone column" }).click();
    await page.getByRole("checkbox", { name: "Aerosol sampler" }).click();
    const bar = page.getByRole("toolbar");
    expect(await bar.innerText()).toContain("2");
    expect(await top()).toEqual(before);
    await bar.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: "Paused 4" }).waitFor();
  });
});

describe("Ledger: an object", () => {
  it("opens over its list, and the list is as it was when it closes", async () => {
    const page = await show("/view/ledger/experiments?q=weather");
    await page
      .getByRole("row", { name: /Station weather/ })
      .getByText("Mast")
      .click();
    await page.getByRole("heading", { level: 1, name: "Station weather" }).waitFor();
    await page.getByRole("link", { name: "Experiments" }).last().click();
    await page.getByRole("heading", { level: 1, name: "Experiments" }).waitFor();
    expect(await page.getByRole("searchbox").inputValue()).toBe("weather");
    expect(await rows(page)).toBe(3);
  });

  it("is found, read and left with the keyboard alone, and the focus is never lost", async () => {
    const page = await show("/view/ledger/experiments");
    const focused = () =>
      page.evaluate(() => {
        const one = document.activeElement as HTMLElement | null;
        return one && one !== document.body ? (one.textContent || one.tagName).trim() : "";
      });
    await page.keyboard.press("/");
    await page.keyboard.type("seis");
    await page.getByRole("link", { name: "Seismometer array" }).waitFor();
    // From the search over the filters and the counts into the list.
    for (let step = 0; step < 12 && (await focused()) !== "Seismometer array"; step += 1) {
      await page.keyboard.press("Tab");
      expect(await focused()).not.toBe("");
    }
    expect(await focused()).toBe("Seismometer array");
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "Seismometer array" }).waitFor();
    await page.waitForTimeout(100);
    expect(await focused()).not.toBe("");
    await page.keyboard.press("Tab");
    expect(await focused()).not.toBe("");
    await page.getByRole("link", { name: "Experiments" }).last().focus();
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "Experiments" }).waitFor();
    await page.waitForTimeout(100);
    expect(await focused()).toBe("Seismometer array");
  });

  it("carries its name from the row to its page", async () => {
    const page = await show("/view/ledger/experiments", 1440, "light", false);
    await page.getByRole("link", { name: "Ozone column" }).click();
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getAnimations()
            .map((one) => (one.effect as KeyframeEffect | null)?.pseudoElement ?? "")
            .join(" "),
        ),
      )
      .toContain("ledger-name");
    await page.getByRole("heading", { level: 1, name: "Ozone column" }).waitFor();
  });

  it("reads its heartbeat bar by bar with the arrow keys", async () => {
    const page = await show("/view/ledger/experiments/seismometer-array");
    const beats = page.getByRole("slider", { name: /Last 48 hours/ });
    await beats.focus();
    await page.keyboard.press("End");
    const said = page.locator(".ledger-beat-tip");
    const first = await said.innerText();
    expect(first).toMatch(/14 Nov.*No readings/);
    expect(await beats.getAttribute("aria-valuetext")).toBe(first);
    await page.keyboard.press("ArrowLeft");
    expect(await said.innerText()).not.toBe(first);
    expect(await beats.getAttribute("aria-valuetext")).toBe(await said.innerText());
  });

  it("begins at its top when it takes the place of another", async () => {
    const page = await show("/view/ledger/experiments/seismometer-array");
    const top = () =>
      page.evaluate(() => document.querySelector("[data-ledger-object]")?.scrollTop ?? -1);
    await page.evaluate(() => document.querySelector("[data-ledger-object]")?.scrollTo(0, 300));
    expect(await top()).toBe(300);
    await page.keyboard.press("ControlOrMeta+k");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("role")))
      .toBe("combobox");
    await page.keyboard.type("ozone");
    await page
      .locator('[role="option"][aria-selected="true"]', { hasText: "Ozone column" })
      .waitFor();
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "Ozone column" }).waitFor();
    expect(await top()).toBe(0);
  });

  it("asks before something is gone", async () => {
    const page = await show("/view/ledger/experiments/ozone-column");
    await page.getByRole("button", { name: "More actions" }).last().click();
    await page.getByRole("menuitem", { name: /Remove/ }).click();
    const question = page.getByRole("alertdialog");
    await question.getByRole("button", { name: "Cancel" }).click();
    await question.waitFor({ state: "hidden" });
    await page.getByRole("heading", { level: 1, name: "Ozone column" }).waitFor();
  });
});

describe("Ledger: a form", () => {
  it("opens over the list, names what is wrong, and adds the record", async () => {
    const page = await show("/view/ledger/experiments");
    await page.getByRole("link", { name: "Add experiment" }).click();
    const form = page.getByRole("dialog", { name: "Add experiment" });
    const send = form.getByRole("button", { name: "Add experiment" });
    await send.click();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-invalid")))
      .toBe("true");
    await form.getByRole("textbox", { name: "Name" }).fill("Sea ice thickness");
    await form.getByRole("textbox", { name: "Code" }).fill("OCE-09");
    await form.getByRole("combobox", { name: "Lead" }).click();
    await page.getByRole("option", { name: /Chloe Marchetti/ }).click();
    await send.click();
    await form.waitFor({ state: "hidden" });
    await page.getByRole("heading", { level: 1, name: "Sea ice thickness" }).waitFor();
    // Nothing was read yet, and the page says so in the timeline and in the place of the chart.
    expect(await page.getByText("No readings yet").count()).toBe(2);
  });

  it("does not throw away what was typed without asking", async () => {
    const page = await show("/view/ledger/experiments/new");
    await page.getByRole("textbox", { name: "Name" }).fill("Sea ice");
    await page.keyboard.press("Escape");
    await page.getByRole("alertdialog").waitFor();
  });
});

describe("Ledger: a strict content security policy", () => {
  it("shows the right numbers when even the rules of the rolling digits are refused", async () => {
    const context = await served.open(1440, "light", {});
    const page = await context.newPage();
    pages.push(page);
    await page.route("**/view/**", async (route) => {
      const answer = await route.fetch();
      const headers = { ...answer.headers() };
      const policy = headers["content-security-policy"] ?? "";
      headers["content-security-policy"] = policy.replace(/ 'sha256-[^']+'/, "");
      await route.fulfill({ response: answer, headers });
    });
    const refused: string[] = [];
    page.on("console", (one) => refused.push(one.text()));
    await page.goto(`${served.origin}/view/ledger/experiments`);
    await settled(page);
    expect(refused.join()).toContain("style-src 'self'");
    // One digit is about 15 pixels wide. All ten beside each other are more than 100.
    const box = await page.locator(".ledger-rolling").nth(2).boundingBox();
    expect(box?.width).toBeLessThan(30);
  });
});

describe("Ledger: the frame", () => {
  it("finds an experiment from everywhere", async () => {
    const page = await show("/view/ledger/stock");
    await page.keyboard.press("ControlOrMeta+k");
    await page.keyboard.type("tide");
    await page.keyboard.press("Enter");
    await page.getByRole("heading", { level: 1, name: "Tide gauge" }).waitFor();
  });

  it("follows the system until somebody chooses, and keeps the choice", async () => {
    const page = await show("/view/ledger/", 1440, "dark");
    const ground = () =>
      page.evaluate(
        () =>
          getComputedStyle(document.body).colorScheme +
          getComputedStyle(document.documentElement).colorScheme,
      );
    expect(await ground()).toContain("light dark");
    await page.getByRole("button", { name: "Ingrid Solheim" }).click();
    await page.getByRole("radio", { name: "Light" }).click();
    expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
    await page.reload();
    expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe("light");
  });

  it("follows a second press while the first still moves", async () => {
    const page = await show("/view/ledger/", 1440, "light", false);
    const bar = page.getByRole("banner");
    await bar.getByRole("link", { name: /^Flights/ }).click();
    await page.waitForTimeout(60);
    await bar.getByRole("link", { name: /^Supplies/ }).click({ force: true });
    await page.getByRole("heading", { level: 1, name: "Stock" }).waitFor();
    await page.waitForTimeout(500);
    expect(await page.getByRole("heading", { level: 1 }).allTextContents()).toEqual(["Stock"]);
    expect(new URL(page.url()).pathname).toBe("/view/ledger/stock");
  });

  it("turns the pages in the direction in which they lie", async () => {
    const page = await show("/view/ledger/flights", 1440, "light", false);
    const across = () =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--across"));
    await page.getByRole("link", { name: "Settings" }).click();
    await expect.poll(across).toBe("1");
    await page.getByRole("heading", { level: 1, name: "Station" }).waitFor();
    await page.waitForTimeout(700);
    await page.getByRole("link", { name: "Overview" }).click();
    await expect.poll(across).toBe("-1");
  });
});

describe("the preview", () => {
  it("does not move its stage for another screen, another mode or another style", async () => {
    const page = await show("/");
    const stage = () => page.locator(".stage").boundingBox();
    await page.frameLocator("iframe").getByRole("heading", { level: 1 }).first().waitFor();
    const before = await stage();
    for (const screen of ["experiments", "sign-in", "public"]) {
      await page.getByLabel("Screen").selectOption(screen);
      expect(await stage()).toEqual(before);
    }
    await page.getByLabel("Mode").selectOption("dark");
    for (const { id } of styles) {
      await page.getByLabel("Style").selectOption(id);
      expect(await stage()).toEqual(before);
    }
    expect(page.url()).toContain("mode=dark");
  });

  it("does not move the page around the stage when the style is changed", async () => {
    const page = await show("/");
    const around = () =>
      page.evaluate(() => ({
        height: document.documentElement.scrollHeight,
        width: document.documentElement.scrollWidth,
        scrolled: window.scrollY,
        bar: document.querySelector("header")?.getBoundingClientRect().height,
        choice: document.querySelector("select")?.getBoundingClientRect().toJSON(),
      }));
    const shown = page.frameLocator("iframe").getByRole("heading", { level: 1 }).first();
    // In a small window the stage gets smaller, and it is still the only thing that changes.
    for (const size of [
      { width: 1440, height: 900 },
      { width: 760, height: 520 },
    ]) {
      await page.setViewportSize(size);
      await shown.waitFor();
      // The stage takes its new size one frame after the window.
      await expect.poll(async () => (await around()).height).toBe(size.height);
      await page.mouse.wheel(0, 200);
      const before = await around();
      for (const screen of ["overview", "experiments", "public"]) {
        await page.getByLabel("Screen").selectOption(screen);
        for (const { id, name } of styles) {
          await page.getByLabel("Style").selectOption(id);
          await page.frameLocator("iframe").locator("html").first().waitFor();
          await shown.waitFor();
          expect(await around(), `${name}, ${screen}`).toEqual(before);
        }
      }
    }
  });
});
