// What somebody does on a page whose application is not there yet. On a slow phone that is seconds.
import type { BrowserContextOptions, Page } from "playwright";
import { describe, expect, test } from "vitest";
import { likeOnPhone, other, phone, useSite, usual } from "./site.ts";

const open = useSite();

interface Early {
  readonly path: string;
  readonly device?: BrowserContextOptions;
  /** What somebody does as soon as the page is seen. */
  readonly act: (page: Page) => Promise<void>;
  /** What has come of it, when the application is there. */
  readonly look: (page: Page) => Promise<void>;
}

const isAlive = (page: Page) => page.evaluate(() => "isAlive" in window);

/** Does it twice: before any script has come, and while the scripts start on a slow phone. */
function early(name: string, { path, device, act, look }: Early): void {
  describe(name, () => {
    for (const when of ["before the scripts", "while they start"]) {
      const isHeld = when === "before the scripts";
      test(when, async () => {
        const visit = async ({ page, problems }: { page: Page; problems: readonly string[] }) => {
          let go = () => {};
          const gone = new Promise<void>((resolve) => {
            go = resolve;
          });
          if (isHeld) {
            await page.route(/\.js$/, async (route) => {
              await gone;
              await route.continue();
            });
          }
          await page.addInitScript(() => {
            addEventListener("livery-alive", () => Object.assign(window, { isAlive: true }));
          });
          await likeOnPhone(page);
          await page.goto(new URL(path, page.url()).href, { waitUntil: "commit" });
          await act(page);
          if (isHeld) expect(await isAlive(page)).toBe(false);
          go();
          await page.waitForFunction(() => "isAlive" in window);
          await look(page);
          expect(problems).toEqual([]);
        };
        await open("/build.json", visit, device);
      });
    }
  });
}

const query = (page: Page) => Object.fromEntries(new URL(page.url()).searchParams);
const bar = (page: Page) => page.getByRole("navigation", { name: "About this screen" });

test("holds the controls of the bar in their place while it comes", async () => {
  const visit = async ({ page }: { page: Page }) => {
    await bar(page).waitFor();
    const { movements, heights } = await bar(page).evaluate((one) => {
      // Lets it come once more, and holds it at one moment after the other: a slow machine would look
      // when it is over.
      one.style.display = "none";
      one.getBoundingClientRect();
      one.style.display = "";
      const movements = one.getAnimations({ subtree: true });
      const seen = new Set<number>();
      for (const part of [0, 0.25, 0.5, 0.75, 0.99]) {
        for (const movement of movements) {
          movement.pause();
          movement.currentTime = part * Number(movement.effect?.getComputedTiming().endTime);
        }
        for (const control of one.querySelectorAll("[role=radio]")) {
          seen.add(Math.round(control.getBoundingClientRect().y));
        }
      }
      return { movements: movements.length, heights: [...seen] };
    });
    expect(movements).toBeGreaterThan(0);
    expect(heights).toHaveLength(1);
  };
  await open("/pages/console/overview", visit, phone);
});

early("presses one after the other", {
  path: "/pages/console/overview",
  act: async (page) => {
    const choices = bar(page);
    for (const name of [other.title, usual.title, other.title]) {
      await choices.getByRole("radio", { name, exact: true }).click();
    }
  },
  look: async (page) => {
    await expect.poll(() => query(page).style).toBe(other.name);
    await expect
      .poll(() => bar(page).getByRole("radio", { name: other.title, exact: true }).isChecked())
      .toBe(true);
  },
});

early("a link of the product, which is followed once", {
  path: "/pages/console/machines",
  act: (page) => page.locator('[data-livery="table.row"] a').first().click(),
  look: async (page) => {
    const path = () => new URL(page.url()).pathname;
    await expect.poll(path).toBe("/pages/console/machine");
    // Followed twice, the way back would lead to the same page.
    await page.goBack();
    await expect.poll(path).toBe("/pages/console/machines");
  },
});

early("choices of different things", {
  path: "/pages/console/overview",
  act: async (page) => {
    await bar(page).getByRole("radio", { name: other.title, exact: true }).click();
    await page.getByRole("button", { name: /^How it looks/ }).click();
  },
  look: async (page) => {
    const panel = page.getByRole("dialog", { name: "How it looks" });
    for (const name of ["Dark", "Compact"]) {
      await panel.getByRole("radio", { name, exact: true }).click();
    }
    await expect
      .poll(() => query(page))
      .toEqual({ style: other.name, mode: "dark", density: "compact" });
  },
});

early("a choice on a phone", {
  path: "/",
  device: phone,
  act: (page) =>
    page.getByRole("banner").getByRole("radio", { name: other.title, exact: true }).click(),
  look: async (page) => {
    await expect.poll(() => query(page).style).toBe(other.name);
    await expect
      .poll(() => page.evaluate(() => document.documentElement.dataset.look))
      .toBe(other.name);
  },
});

const box = (page: Page) => page.getByRole("main").getByRole("checkbox", { name: "Costs" }).first();

early("a box that is ticked", {
  path: "/components/checkbox",
  act: (page) => box(page).click(),
  look: async (page) => {
    await expect.poll(() => box(page).getAttribute("aria-checked")).toBe("true");
    await box(page).click();
    await expect.poll(() => box(page).getAttribute("aria-checked")).toBe("false");
  },
});

const row = (page: Page) =>
  page.getByRole("main").getByRole("checkbox", { checked: false }).first();

early("a box that is ticked with the keyboard", {
  path: "/pages/console/machines",
  act: (page) => row(page).press("Space"),
  look: async (page) => {
    // The first box is for all of them.
    await expect.poll(() => row(page).count()).toBe(0);
  },
});

const tab = (page: Page, name: RegExp) =>
  page.getByRole("main").getByRole("tablist").first().getByRole("tab", { name });

early("a tab, and a key on it", {
  path: "/components/tabs",
  act: async (page) => {
    await tab(page, /^Response/).click();
    await tab(page, /^Response/).press("ArrowLeft");
    await page.keyboard.press("Enter");
  },
  look: async (page) => {
    await expect.poll(() => tab(page, /^Request/).getAttribute("aria-selected")).toBe("true");
    expect(await tab(page, /^Request/).evaluate((one) => one === document.activeElement)).toBe(
      true,
    );
  },
});

for (const key of ["Enter", "Space"]) {
  early(`a button that is pressed with ${key}`, {
    path: "/components/dialog",
    act: (page) => page.getByRole("button", { name: "Add a machine" }).first().press(key),
    look: async (page) => {
      const dialog = page.getByRole("dialog", { name: "Add a machine" });
      await dialog.waitFor();
      // Pressed twice it would close again, or open two.
      await page.waitForTimeout(300);
      expect(await dialog.count()).toBe(1);
    },
  });
}

const search = (page: Page) => page.getByRole("searchbox").first();

early("a text, half of it before", {
  path: "/pages/console/machines",
  act: async (page) => {
    await search(page).click();
    await page.keyboard.type("primry");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
  },
  look: async (page) => {
    expect(await search(page).inputValue()).toBe("primry");
    // The caret is where it was.
    await page.keyboard.type("a");
    expect(await search(page).inputValue()).toBe("primary");
    // And the list knows what is looked for.
    const names = page.locator('[data-livery="table.row"]');
    await expect
      .poll(async () => (await names.allTextContents()).filter((text) => !/primary/.test(text)))
      .toEqual([]);
    expect(await names.count()).toBeGreaterThan(0);
  },
});

early("a text in place of another", {
  path: "/components/textarea",
  act: (page) => page.getByRole("textbox").first().fill("Nothing was lost."),
  look: async (page) => {
    await page.waitForTimeout(300);
    expect(await page.getByRole("textbox").first().inputValue()).toBe("Nothing was lost.");
  },
});

early("a text that is chosen, to write another one over it", {
  path: "/components/textarea",
  act: async (page) => {
    await page.getByRole("textbox").first().click();
    await page.keyboard.press("ControlOrMeta+a");
  },
  look: async (page) => {
    await page.keyboard.type("Nothing was lost.");
    expect(await page.getByRole("textbox").first().inputValue()).toBe("Nothing was lost.");
  },
});

early("a word that is written and chosen, to write another one over it", {
  path: "/pages/console/machines",
  act: async (page) => {
    await search(page).click();
    await page.keyboard.type("primry");
    await page.keyboard.press("ControlOrMeta+a");
  },
  look: async (page) => {
    await page.keyboard.type("replica");
    expect(await search(page).inputValue()).toBe("replica");
  },
});

early("a code, digit by digit", {
  path: "/components/one-time-code-input",
  act: async (page) => {
    await page.getByRole("main").getByRole("textbox").first().click();
    await page.keyboard.type("123");
  },
  look: async (page) => {
    const digits = page.getByRole("main").getByRole("textbox");
    const all = async () =>
      (await Promise.all([0, 1, 2, 3].map((place) => digits.nth(place).inputValue()))).join("");
    await expect.poll(all).toBe("123");
  },
});

// Not by its name, which React Aria puts together a moment after the application is there.
const month = (page: Page) => page.getByRole("main").getByRole("spinbutton").first();

early("a date, in a part that is no field", {
  path: "/components/date-time-input",
  act: async (page) => {
    await month(page).click();
    await page.keyboard.type("7");
  },
  look: async (page) => {
    await expect.poll(() => month(page).getAttribute("aria-valuenow")).toBe("7");
  },
});
