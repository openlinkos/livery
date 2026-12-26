// Opens every page of the built site in a browser, under its Content-Security-Policy.
import { globSync, readFileSync } from "node:fs";
import { basename } from "node:path";
import { manifests } from "@openlinkos/livery-pages/manifest";
import { components, hyphenate, moments } from "@openlinkos/livery-spec";
import { expect, test } from "vitest";
import { summaries, titlesOfDocuments } from "../src/docs/chinese.ts";
import { nameOfScreen } from "../src/gallery/names.ts";
import { opens } from "../src/gallery/opens.ts";
import { nameOf } from "../src/shots.ts";
import { type Opened, phone, quiet, repository as root, styles, useSite } from "./site.ts";

const documents = globSync("docs/spec/*.md", { cwd: root })
  .map((file) => basename(file, ".md"))
  .filter((name) => name !== "README");
const names = Object.keys(components);
/** The headings of the document, as their links have them. */
const patterns = [
  ...readFileSync(`${root}/docs/spec/patterns.md`, "utf8").matchAll(/^## (.+)$/gm),
].flatMap(([, title = ""]) =>
  title === "Adding a pattern" ? [] : [title.toLowerCase().replaceAll(" ", "-")],
);

const plain = [
  "/",
  "/styles",
  ...styles.map(({ name }) => `/styles/${name}`),
  "/styles/base",
  "/pages",
  "/pages/console",
  "/start",
  "/foundations",
  ...globSync("site/src/foundations/topics/*.tsx", { cwd: root }).map(
    (file) => `/foundations/${basename(file, ".tsx")}`,
  ),
  "/patterns",
  ...patterns.map((id) => `/patterns/${id}`),
  "/components",
  "/motion",
  "/spec",
  ...documents.map((name) => `/spec/${name}`),
  "/agents",
  "/changes",
];

const open = useSite();

/** Makes the window as narrow as a phone. Nothing may be wider than it then. */
async function narrow(opened: Opened): Promise<void> {
  const { page } = opened;
  // What the pointer has opened would stay where the pointer is, outside of the window.
  await page.mouse.move(0, 0);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 360, height: 740 });
  const beside = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
  // Asked again from here. A function that waits in the page is evaluated there from a string, which
  // the policy of the site refuses and reports, as if the site had done it.
  let wide = await page.evaluate(beside);
  for (let left = 50; wide !== 0 && left > 0; left--) {
    await page.waitForTimeout(100);
    wide = await page.evaluate(beside);
  }
  expect(wide, "pixels beside the window").toBe(0);
}

/** Goes down the page, so that everything comes that waits until somebody is near it. */
async function walk({ page }: Opened): Promise<void> {
  for (let left = 60; left > 0; left--) {
    const isDown = await page.evaluate(() => {
      scrollBy({ top: innerHeight * 0.8, behavior: "instant" });
      return scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    });
    await page.waitForTimeout(60);
    if (isDown) return;
  }
}

/** The pictures that are seen and not there. A row of them may go on beside the window. */
const missing = ({ page }: Opened) =>
  page.evaluate(async () => {
    const seen = [...document.images].filter((image) => {
      const { left, right } = image.getBoundingClientRect();
      return image.checkVisibility() && right > 0 && left < innerWidth;
    });
    await Promise.race([
      Promise.all(seen.map((image) => image.decode().catch(() => {}))),
      new Promise((resolve) => setTimeout(resolve, 10_000)),
    ]);
    return seen.filter(({ naturalWidth }) => naturalWidth === 0).map(({ src }) => src);
  });

test.concurrent.each(plain)("shows %s, on a phone as well", async (path) => {
  await open(path, async (opened) => {
    const { page, problems } = opened;
    await page.locator("h1").first().waitFor();
    await page.waitForLoadState("load");
    expect(await page.title()).toContain("Livery");
    expect(await page.getByText("This page does not exist").count()).toBe(0);
    await walk(opened);
    expect(await missing(opened), "pictures that did not come").toEqual([]);
    // Each one is a whole application, and a page with several of them stutters.
    expect(await page.locator("iframe").count(), "consoles that run").toBeLessThan(2);
    await narrow(opened);
    expect(problems).toEqual([]);
  });
});

/** What one reads on a page. Code has its own words, and so has what stands on a stage. */
const wordsOn = ({ page }: Opened) =>
  page.evaluate(() => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found: string[] = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent?.checkVisibility()) continue;
      if (parent.closest('[lang="en"], pre, code, script, .stage:not([data-shown])')) continue;
      found.push(node.textContent ?? "");
    }
    return found;
  });

/** Four English words after each other. A name or a word of the code is shorter. */
const sentence = /[A-Za-z][a-z’']* (?:[a-z’']+ ){2,}[a-z’']+/;

test.concurrent.each(plain)("says all of %s in Chinese, on a phone as well", async (path) => {
  await open(
    path,
    async (opened) => {
      const { page, problems } = opened;
      await page.locator("h1").first().waitFor();
      await walk(opened);
      expect(await page.evaluate(() => document.documentElement.lang)).toBe("zh-CN");
      // One document is there in English only, and says so.
      const words = await wordsOn(opened);
      // What a commit says is what somebody wrote.
      if (path !== "/changes") {
        expect(words.filter((text) => sentence.test(text))).toEqual([]);
      }
      await narrow(opened);
      expect(problems).toEqual([]);
    },
    { locale: "zh-CN", colorScheme: "dark" },
  );
});

test("shows each style in its own pictures", async () => {
  await open("/", async ({ page }) => {
    const first = page.locator('img[src*="/assets/shots/"]').first();
    const [folder] = ((await first.getAttribute("src")) ?? "").split(/(?<=\/shots\/[^/]+\/)/);
    for (const mode of ["light", "dark"]) {
      const all = [...styles.map(({ name }) => name), "base"].map((style) => ({
        style,
        address: `${folder}${nameOf("view", { screen: "overview", style, mode, language: "en" }, 1080)}`,
      }));
      // How much of the picture has another colour in the other one. The icons alone, which a style
      // changes as well, are less than one part in a hundred.
      const alike = await page.evaluate(async (all) => {
        const [width, height] = [144, 90];
        const drawn = await Promise.all(
          all.map(async ({ style, address }) => {
            const image = new Image();
            image.src = address;
            await image.decode();
            const context = new OffscreenCanvas(width, height).getContext("2d");
            context?.drawImage(image, 0, 0, width, height);
            return { style, dots: context?.getImageData(0, 0, width, height).data ?? [] };
          }),
        );
        return drawn.flatMap((one, index) =>
          drawn.slice(index + 1).flatMap((other) => {
            let others = 0;
            for (let dot = 0; dot < one.dots.length; dot += 4) {
              const isOther = [0, 1, 2].some(
                (part) => Math.abs((one.dots[dot + part] ?? 0) - (other.dots[dot + part] ?? 0)) > 6,
              );
              if (isOther) others++;
            }
            return others / (width * height) < 0.2 ? [`${one.style} and ${other.style}`] : [];
          }),
        );
      }, all);
      expect(alike, mode).toEqual([]);
    }
  });
});

test("has room for everything on the first page, however wide the window is", async () => {
  for (const language of ["en", "zh-CN"]) {
    await open(`/?language=${language}`, async ({ page }) => {
      await page.locator("h1").waitFor();
      for (const width of [320, 360, 390, 430, 600, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const wrong = await page.evaluate(() => {
          const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          // The control that dresses the site is at hand in every window, and whole.
          const box = document.querySelector("header .style-switch")?.getBoundingClientRect();
          const isWhole = box && box.left >= 0 && box.right <= innerWidth && box.width > 0;
          return [...(wide > 0 ? [`${wide} px beside it`] : []), ...(isWhole ? [] : ["no switch"])];
        });
        expect(wrong, `${language}, ${width} px`).toEqual([]);
      }
    });
  }
});

test("says how much there is, as it is", () => {
  const text = (file: string) =>
    readFileSync(`${root}/site/dist/${file}.html`, "utf8").replaceAll(/<[^>]*>/g, "");
  const screens = manifests.flatMap(({ screens }) => screens).length;
  expect(text("en/index")).toContain(`from ${names.length} components`);
  expect(text("en/index")).toContain(`All ${screens} screens`);
  expect(text("zh-CN/index")).toContain(`${names.length} 个组件`);
  expect(text("zh-CN/index")).toContain(`全部 ${screens} 屏`);
  expect(text("en/foundations")).toContain(`${Object.keys(moments).length} moments`);
});

test("has a Chinese name for everything", () => {
  for (const { screens } of manifests) {
    for (const screen of screens) {
      const { page, state, shows } = nameOfScreen(screen, "zh-CN");
      for (const word of [page, state, shows]) expect(word, screen.id).toMatch(/\p{Script=Han}/u);
    }
  }
  expect(Object.keys(summaries).sort()).toEqual([...names].sort());
  expect(Object.keys(titlesOfDocuments).sort()).toEqual(["", ...documents].sort());
});

test.concurrent.each(
  manifests.flatMap(({ name, screens }) => screens.map(({ id }) => `/pages/${name}/${id}`)),
)("shows %s in the whole window", async (path) => {
  await open(path, async ({ page, problems }) => {
    await page.locator("h1").first().waitFor();
    expect(await page.getByText("This page does not exist").count()).toBe(0);
    expect(problems).toEqual([]);
  });
});

test.concurrent.each(names)(
  "shows %s, also with the focus, under the pointer and on a phone",
  async (name) => {
    await open(`/components/${hyphenate(name)}`, async (opened) => {
      const { page, problems } = opened;
      await page.getByRole("heading", { name, level: 1, exact: true }).waitFor();
      // It has everything that the specification says, with each example at work.
      for (const id of ["when-to-use", "props", "accessibility", "do-and-do-not"]) {
        expect(await page.locator(`[id="${id}"]`).count(), id).toBe(1);
      }
      const controls = page.locator(".stage").locator("button, a, input, textarea, [tabindex='0']");
      for (const control of (await controls.all()).slice(0, 12)) {
        // A library may put an input of no size beside a control, for forms. Nobody can point at it.
        const box = await control.boundingBox();
        if (!box?.width || !box.height || !(await control.isEnabled())) continue;
        // The focus brings it into view.
        await control.focus();
        const { x, y } = (await control.boundingBox()) ?? box;
        await page.mouse.move(x + box.width / 2, y + box.height / 2);
      }
      await narrow(opened);
      // Styles written into the page at run time would be refused, and reported here.
      expect(problems).toEqual([]);
    });
  },
);

test.concurrent.each(names)("says all about %s in Chinese", async (name) => {
  await open(
    `/components/${hyphenate(name)}`,
    async (opened) => {
      await opened.page.locator("h1").first().waitFor();
      // What stands in quotation marks is spoken about.
      const words = (await wordsOn(opened)).map((text) => text.replace(/「[^」]*」/g, ""));
      expect(words.filter((text) => sentence.test(text))).toEqual([]);
      expect(opened.problems).toEqual([]);
    },
    { locale: "zh-CN", colorScheme: "dark" },
  );
});

test("gives a page as text, to copy and to an assistant", async () => {
  await open("/patterns/empty", async ({ page, problems }) => {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copy page" }).click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toMatch(/^\[Patterns\][^\n]*\n\n# Empty\n/);
    await page.getByRole("button", { name: "Other ways to read this page" }).click();
    const ask = page.getByRole("menuitem", { name: "Ask Claude about it" });
    expect(decodeURIComponent((await ask.getAttribute("href")) ?? "")).toContain(
      "https://livery.openlinkos.com/patterns/empty.md",
    );
    await page.getByRole("menuitem", { name: "View as Markdown" }).click();
    await page.waitForURL(/\/patterns\/empty\.md/);
    expect(problems).toEqual([]);
  });
});

test("shows in a page the dialog that a screen has opened, and leaves the focus with the page", async () => {
  await open("/patterns/destructive-actions", async ({ page }) => {
    const dialog = page.locator(".live iframe").contentFrame().getByRole("alertdialog");
    await dialog.waitFor();
    await quiet(page);
    expect(await page.evaluate(() => document.activeElement?.localName)).toBe("body");
    await dialog.getByRole("textbox").fill("12");
    await dialog.getByRole("button", { name: "Remove machines" }).click();
    await dialog.waitFor({ state: "hidden" });
  });
});

// The longest names there are: of roles in the one, of selectors in the others. On Linux, Chromium makes
// every letter whole pixels wide, and a name of forty letters 20 pixels longer. The test does the same.
test.each(["/spec/tokens", "/components/progress", "/components/command-palette"])(
  "has room for every column of %s on a wide screen, in Chinese as well",
  async (path) => {
    for (const locale of ["en-US", "zh-CN"]) {
      const look = async ({ page }: Opened) => {
        const tables = page.locator(".sideways");
        expect(await tables.count()).toBeGreaterThan(5);
        await page.evaluate(async () => void (await document.fonts.ready));
        const wide = await tables.evaluateAll((all) => {
          const pen = document.createElement("canvas").getContext("2d");
          if (!pen) throw new Error("There is nothing to measure letters with.");
          for (const code of all.flatMap((one) => [...one.querySelectorAll("code")])) {
            const { fontSize, fontFamily } = getComputedStyle(code);
            pen.font = `${fontSize} ${fontFamily}`;
            const { width } = pen.measureText("0");
            code.style.letterSpacing = `${Math.round(width) - width}px`;
          }
          return all
            .filter((one) => one.scrollWidth > one.clientWidth)
            .map((one) => `${one.scrollWidth - one.clientWidth} px: ${one.textContent}`);
        });
        expect(wide).toEqual([]);
      };
      await open(path, look, { locale, viewport: { width: 1440, height: 900 } });
    }
  },
);

test("shows in a page on a phone the list that a wide table becomes", async () => {
  await open(
    "/patterns/getting-around",
    async ({ page }) => {
      await quiet(page);
      const table = page
        .locator(".live iframe")
        .contentFrame()
        .locator('[data-livery="table.scroll"]');
      const isCutOff = () => table.evaluate((box) => box.scrollWidth > box.clientWidth);
      await expect.poll(isCutOff).toBe(false);
      expect(await page.evaluate(() => document.activeElement?.localName)).toBe("body");
    },
    phone,
  );
});

test("knows which screens have opened something", async () => {
  const [manifest] = manifests;
  const found: string[] = [];
  await open("/build.json", async ({ page }) => {
    for (const { id } of manifest?.screens ?? []) {
      const still = `/still/pages/console/${id}?language=en&style=${styles[0]?.name}&awake=`;
      await page.goto(new URL(still, page.url()).href);
      await quiet(page);
      if ((await page.getByRole("dialog").or(page.getByRole("alertdialog")).count()) > 0) {
        found.push(id);
      }
    }
  });
  expect(found.sort()).toEqual([...opens].sort());
}, 180_000);

test("has a working button on the page of the button", async () => {
  await open("/components/button", async ({ page }) => {
    await page.getByRole("button", { name: "Delete its backups" }).click();
    await page.getByText("You pressed “Delete its backups”.").waitFor();
  });
});

test("shows every moment as often as one likes", async () => {
  await open("/motion", async ({ page, problems }) => {
    await page.getByRole("heading", { name: "Movement", level: 1 }).waitFor();
    let pressed = 0;
    for (const moment of Object.keys(moments)) {
      const section = page.getByRole("region", { name: moment, exact: true }).first();
      const replay = section.locator(".example-head button");
      if ((await replay.count()) === 0) continue;
      // Twice, there and back.
      for (let round = 0; round < 2; round++, pressed++) await replay.click();
    }
    expect(pressed).toBeGreaterThan(10);
    expect(problems).toEqual([]);
  });
}, 30_000);

test("turns one page of a product into the next", async () => {
  await open("/pages/console/machines", async ({ page, problems }) => {
    await page.getByRole("heading", { name: "Machines", level: 1 }).waitFor();
    // Other things may turn at the same time, so it looks until it sees the title.
    const seen = page.evaluate(
      () =>
        new Promise<string>((resolve) => {
          const look = () => {
            const title = document
              .getAnimations()
              .map(({ effect }) => String((effect as KeyframeEffect).pseudoElement))
              .find((name) => name === "::view-transition-group(livery-title)");
            if (title) resolve(title);
            else requestAnimationFrame(look);
          };
          look();
        }),
    );
    await page.locator('[data-livery="table.row"] a').first().click();
    await seen;
    expect(new URL(page.url()).pathname).toBe("/pages/console/machine");
    expect(problems).toEqual([]);
  });
});

test("says so when there is no such page", async () => {
  for (const path of ["/nowhere", "/components/nothing", "/pages/console/nothing"]) {
    await open(path, async ({ page }) => {
      await page.getByText("This page does not exist").waitFor();
    });
  }
});

test("leads from a style that is not offered to those that are", async () => {
  await open("/styles/none", async ({ page, problems }) => {
    await page.getByRole("heading", { level: 1 }).getByText("Styles").waitFor();
    expect(new URL(page.url()).pathname).toBe("/styles");
    expect(problems).toEqual([]);
  });
});

test("leads to everything by its name", async () => {
  await open("/", async ({ page, problems }) => {
    await page.locator("h1").first().waitFor();
    await page.keyboard.press("ControlOrMeta+k");
    await page.getByRole("combobox").fill("Terminal");
    await page
      .getByRole("option", { name: /^Terminal/ })
      .first()
      .click();
    await page.getByRole("heading", { level: 1 }).getByText("Terminal").waitFor();
    expect(problems).toEqual([]);
  });
});
