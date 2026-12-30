import type { Page } from "playwright";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  type Mode,
  type Served,
  servePreview,
  settled,
  type Width,
} from "../preview/scripts/serve.ts";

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
  {
    width = 1440,
    mode = "light",
    still = true,
  }: { width?: Width; mode?: Mode; still?: boolean } = {},
): Promise<Page> {
  const context = await served.open(width, mode, still ? {} : { reducedMotion: "no-preference" });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  pages.push(page);
  await page.goto(`${served.origin}/view/docket${address}`);
  await settled(page);
  return page;
}
const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name }).waitFor();
const names = async (page: Page) =>
  (await page.locator("[data-docket-list] a[href*='/experiments/']").allInnerTexts()).map(
    (one) => one.split("\n")[0] ?? "",
  );
const focused = (page: Page) =>
  page.evaluate(() => {
    const one = document.activeElement as HTMLElement | null;
    return one && one !== document.body ? (one.textContent || one.tagName).trim() : "";
  });

describe("Docket: a list", () => {
  it("folds the other groups away for the count that is pressed, and opens them again", async () => {
    const page = await show("/experiments");
    expect(await names(page)).toHaveLength(18);
    const paused = page.getByRole("button", { name: /^Paused/ });
    await paused.click();
    expect(await paused.getAttribute("aria-pressed")).toBe("true");
    expect(await names(page)).toHaveLength(2);
    // The others are still there, each as a strip that opens it.
    await page.getByRole("button", { name: /^Stopped/ }).click();
    expect(await names(page)).toEqual(["Seismometer array"]);
    await page.getByRole("button", { name: /^Stopped/ }).click();
    expect(await names(page)).toHaveLength(18);
  });

  it("fills the window down to the bar at the foot, and nothing more", async () => {
    const page = await show("/flights");
    const [list, foot] = await Promise.all([
      page.locator("[data-docket-list]").boundingBox(),
      page.locator("footer").first().boundingBox(),
    ]);
    expect(Math.abs((list?.y ?? 0) + (list?.height ?? 0) - (foot?.y ?? 0))).toBeLessThan(2);
  });

  it("keeps its columns when groups are folded and the window has no room for all of them", async () => {
    const page = await show("/experiments?state=gaps");
    for (const width of [1440, 1200, 1024, 900, 768]) {
      await page.setViewportSize({ width, height: 900 });
      // The columns go one frame after the window.
      await expect
        .poll(async () => (await page.locator(".docket-name").first().boundingBox())?.width, {
          message: `the name at ${width}`,
        })
        .toBeGreaterThan(130);
      const [list, row] = await Promise.all([
        page.locator("[data-docket-list] table").boundingBox(),
        page.locator(".docket-row").first().boundingBox(),
      ]);
      expect((row?.x ?? 0) + (row?.width ?? 0), `the row at ${width}`).toBeCloseTo(
        (list?.x ?? 0) + (list?.width ?? 0),
        0,
      );
    }
  });

  it("ticks all rows that are in view, and goes from name to name with the arrow keys", async () => {
    const page = await show("/experiments?state=gaps");
    await page.getByRole("checkbox", { name: "All experiments" }).click();
    await page.getByRole("toolbar", { name: "2 selected" }).waitFor();
    const order = await names(page);
    await page.getByRole("link", { name: order[0] }).focus();
    await page.keyboard.press("ArrowDown");
    expect(await focused(page)).toBe(order[1]);
    await page.keyboard.press("ArrowUp");
    expect(await focused(page)).toBe(order[0]);
  });

  it("gives few rows the height of many", async () => {
    const page = await show("/experiments");
    const height = () =>
      page
        .locator(".docket-row")
        .first()
        .evaluate((row) => row.getBoundingClientRect().height);
    const many = await height();
    await page.keyboard.press("/");
    await page.keyboard.type("weather");
    await expect.poll(() => names(page)).toHaveLength(3);
    expect(await height()).toBeGreaterThan(many * 2);
  });

  it("says when nothing matches, and brings everything back", async () => {
    const page = await show("/experiments?q=whale");
    await page.getByText("No experiments match").waitFor();
    await page.getByRole("button", { name: "Clear" }).click();
    expect(await names(page)).toHaveLength(18);
  });

  it("does something with the ticked rows in the place of the answer", async () => {
    const page = await show("/experiments");
    await page.getByRole("checkbox", { name: "Ozone column" }).click();
    await page.getByRole("checkbox", { name: "Aerosol sampler" }).click();
    const bar = page.getByRole("toolbar");
    expect(await bar.innerText()).toContain("2");
    await bar.getByRole("button", { name: "Pause" }).click();
    await page.getByRole("button", { name: /^Paused\s*4/ }).waitFor();
  });
});

describe("Docket: a matter", () => {
  it("is opened, decided and followed by the next one, with one hand on the keyboard", async () => {
    const page = await show("/experiments");
    const order = await names(page);
    await page.getByRole("link", { name: order[0] }).focus();
    await page.keyboard.press("Enter");
    await title(page, order[0] ?? "");
    expect(await names(page)).toEqual(order);
    await page.keyboard.press("j");
    await title(page, order[1] ?? "");
    await page.keyboard.press("j");
    await title(page, order[2] ?? "");
    await page.keyboard.press("k");
    await title(page, order[1] ?? "");
  });

  it("goes on with the matter that was next, when an answer has moved the open one", async () => {
    const page = await show("/experiments");
    const order = await names(page);
    const at = order.indexOf("Ozone column");
    await page.getByRole("link", { name: "Ozone column" }).click();
    await title(page, "Ozone column");
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await page.getByRole("button", { name: "Resume", exact: true }).waitFor();
    await page.keyboard.press("j");
    await title(page, order[at + 1] ?? "");
  });

  it("keeps the search of its list beside it and after it", async () => {
    const page = await show("/experiments?q=weather");
    await page.getByRole("link", { name: "Station weather" }).click();
    await title(page, "Station weather");
    expect(await names(page)).toHaveLength(3);
    await page.getByRole("link", { name: "Experiments" }).last().click();
    await title(page, "Experiments");
    expect(await page.getByRole("searchbox").inputValue()).toBe("weather");
    await page.waitForTimeout(100);
    expect(await focused(page)).toBe("Station weather");
  });

  it("keeps one edge on a phone: names, large values and the planes of the groups", async () => {
    const page = await show("/flights", { width: 390 });
    const edges = await page.evaluate(() => {
      const words = (selector: string, side: "left" | "right") => {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector(selector) as Element);
        return Math.round(range.getBoundingClientRect()[side]);
      };
      return {
        // The sign of the kind is the first thing on the line of the name.
        left: [
          words(".docket-list-head > button > span", "left"),
          words(".docket-row .docket-name > b", "left"),
        ],
        right: [
          words(".docket-list-head b", "right"),
          words(".docket-row > [data-phone=end]", "right"),
        ],
      };
    });
    expect(new Set(edges.left).size).toBe(1);
    expect(Math.abs((edges.right[0] ?? 0) - (edges.right[1] ?? 0))).toBeLessThan(3);
  });

  it("covers its list on a phone, and has the way back at the head", async () => {
    const page = await show("/experiments", { width: 390 });
    await page.getByRole("link", { name: "Seismometer array" }).click();
    await title(page, "Seismometer array");
    expect(await page.locator("[data-docket-list]").isVisible()).toBe(false);
    await page.getByRole("link", { name: "Experiments" }).first().click();
    await title(page, "Experiments");
  });

  it("asks from the foot, with the safe answer where the hand already is", async () => {
    const page = await show("/experiments/ozone-column");
    const answer = await page.locator('.docket-button[data-kind="main"]').boundingBox();
    await page.getByRole("button", { name: "More actions" }).last().click();
    await page.getByRole("menuitem", { name: /Remove/ }).click();
    const question = page.getByRole("alertdialog");
    const keep = question.getByRole("button", { name: "Cancel" });
    await expect.poll(() => focused(page)).toBe("Cancel");
    const place = await keep.boundingBox();
    expect(Math.abs((place?.y ?? 0) - (answer?.y ?? 0))).toBeLessThan(2);
    expect((place?.x ?? 0) + (place?.width ?? 0)).toBeCloseTo(
      (answer?.x ?? 0) + (answer?.width ?? 0),
      0,
    );
    await keep.click();
    await question.waitFor({ state: "hidden" });
    await title(page, "Ozone column");
  });
});

describe("Docket: a form", () => {
  it("names what is wrong, adds the record and opens it", async () => {
    const page = await show("/experiments/new");
    const send = page.getByRole("button", { name: "Add experiment" });
    await send.click();
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("aria-invalid")))
      .toBe("true");
    await page.getByRole("textbox", { name: "Name" }).fill("Sea ice thickness");
    await page.getByRole("textbox", { name: "Code" }).fill("OCE-09");
    await page.getByRole("combobox", { name: "Lead" }).click();
    await page.getByRole("option", { name: /Chloe Marchetti/ }).click();
    await send.click();
    await title(page, "Sea ice thickness");
  });

  it("does not throw away what was typed without asking", async () => {
    const page = await show("/experiments/new");
    await page.getByRole("textbox", { name: "Name" }).fill("Sea ice");
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("alertdialog").waitFor();
  });
});

describe("Docket: the frame", () => {
  it("has the answer at the same point of the window on every page", async () => {
    const page = await show("/");
    const corner = async (address: string) => {
      await page.goto(`${served.origin}/view/docket${address}`);
      await settled(page);
      const box = await page.locator('.docket-button[data-kind="main"]').last().boundingBox();
      return box && [Math.round(box.x + box.width), Math.round(box.y + box.height / 2)];
    };
    const first = await corner("/");
    for (const address of [
      "/experiments",
      "/experiments/new",
      "/experiments/ozone-column",
      "/flights/FS-214",
      "/stock",
      "/settings",
      "/sign-in",
    ])
      expect(await corner(address)).toEqual(first);
  });

  it("finds an experiment from everywhere", async () => {
    const page = await show("/stock");
    await page.keyboard.press("ControlOrMeta+k");
    await expect
      .poll(() => page.evaluate(() => document.activeElement?.getAttribute("role")))
      .toBe("combobox");
    await page.keyboard.type("tide");
    await page
      .locator('[role="option"][aria-selected="true"]', { hasText: "Tide gauge" })
      .waitFor();
    await page.keyboard.press("Enter");
    await title(page, "Tide gauge");
  });

  it("follows the system until somebody chooses, and keeps the choice", async () => {
    const page = await show("/", { mode: "dark" });
    const mode = () => page.evaluate(() => document.documentElement.dataset.mode);
    expect(await mode()).toBeUndefined();
    await page.getByRole("button", { name: /Ingrid Solheim/ }).click();
    await page.getByRole("radio", { name: "Light" }).click();
    expect(await mode()).toBe("light");
    await page.reload();
    expect(await mode()).toBe("light");
  });

  it("follows a second press while the first still moves", async () => {
    const page = await show("/", { still: false });
    const functions = page.getByRole("navigation").first();
    await functions.getByRole("link", { name: /^Flights/ }).click();
    await page.waitForTimeout(80);
    await functions.getByRole("link", { name: /^Supplies/ }).click({ force: true });
    await title(page, "Stock");
    await page.waitForTimeout(600);
    expect(await page.getByRole("heading", { level: 1 }).allTextContents()).toEqual(["Stock"]);
  });

  it("stretches the matter over the list, and draws the list together", async () => {
    const page = await show("/experiments", { still: false });
    await page.waitForTimeout(700);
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
      .toMatch(/docket-list.*docket-case|docket-case.*docket-list/);
    await title(page, "Ozone column");
  });
});

describe("Docket: a strict content security policy", () => {
  it("is kept without an exception on every kind of page", async () => {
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
    page.on("console", (one) => {
      if (one.type() === "error" || one.type() === "warning") refused.push(one.text());
    });
    for (const address of ["", "/experiments", "/experiments/new", "/settings", "/public"]) {
      await page.goto(`${served.origin}/view/docket${address}`);
      await settled(page);
    }
    expect(refused).toEqual([]);
  });
});

describe("Docket: its parts", () => {
  /** One part alone, on a page that has no title. */
  const part = async (name: string) => {
    const context = await served.open(1440, "light");
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    pages.push(page);
    await page.goto(`${served.origin}/view/docket/parts/${name}`);
    await page.locator(`[data-part="${name}"]`).waitFor();
    return page;
  };

  it("unfolds a line of a small table, and opens it for a press anywhere else in it", async () => {
    const page = await part("lines");
    const more = page.getByRole("button", { name: "Training, Ingrid Solheim" });
    await more.click();
    await expect.poll(() => more.getAttribute("aria-expanded")).toBe("true");
    await page.getByText("Crevasse rescue, Fire team").waitFor();
    expect(page.url()).toContain("/parts/lines");
    await more.click();
    await page.getByText("Crevasse rescue, Fire team").waitFor({ state: "detached" });
    await page.getByRole("cell", { name: "Fulmar 6" }).click();
    await title(page, "Tomás Arrieta");
  });

  it("puts the values of a line under its name where the columns have no room", async () => {
    const page = await part("lines");
    const long = page.locator(".docket-lines").nth(1);
    const isTight = () => long.evaluate((table) => "tight" in (table as HTMLElement).dataset);
    expect(await isTight()).toBe(false);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(isTight).toBe(true);
    const past = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(past).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect.poll(isTight).toBe(false);
  });

  it("says what a column of a silhouette stands for, when it is pointed at", async () => {
    const page = await show("/experiments/seismometer-array");
    const hours = page.getByRole("img", { name: /Last 48 hours/ }).first();
    const box = await hours.boundingBox();
    if (!box) throw new Error("The silhouette is not drawn.");
    await hours.hover({ position: { x: box.width - 4, y: 10 } });
    await page.getByText(/^14 Nov, .*: No readings$/).waitFor();
    await hours.hover({ position: { x: 4, y: 10 } });
    await page.getByText(/^12 Nov, .*: All readings$/).waitFor();
  });

  /** The column that is pointed at is marked, and the press lands on the mark. */
  it("goes on saying it when the mouse presses where it points", async () => {
    const page = await show("/experiments/seismometer-array");
    const hours = page.getByRole("img", { name: /Last 48 hours/ }).first();
    await hours.hover({ position: { x: 4, y: 10 } });
    await page.locator(".docket-silhouette-at").waitFor();
    await page.mouse.down();
    await page.mouse.up();
    // As long as a tooltip needs to go.
    await page.waitForTimeout(450);
    expect(await page.getByText(/^12 Nov, .*: All readings$/).count()).toBe(1);
  });

  it("reads a row of the queue that has no address, and opens the others", async () => {
    const page = await part("queue");
    const queue = page.locator(".docket-queue");
    const paused = queue.getByRole("listitem").filter({ hasText: "Emperor colony count" });
    expect(await paused.getByRole("link").count()).toBe(0);
    expect(await queue.getByRole("link").count()).toBeGreaterThan(3);
  });

  // The next plane covers what goes past its own, so that a word is cut there without a sign of it.
  it("keeps every word on its plane, also where the planes are narrow", async () => {
    const past = (page: Page) =>
      page.evaluate(() =>
        [
          ...document.querySelectorAll(
            ".docket-figures > div, .docket-course > button, .docket-steps > li",
          ),
        ].flatMap((plane) => {
          const words = document.createRange();
          words.selectNodeContents(plane);
          const end = Math.max(...[...words.getClientRects()].map((one) => one.right));
          return end > plane.getBoundingClientRect().right + 0.5 ? [plane.textContent] : [];
        }),
      );
    for (const [path, width] of [
      ["/experiments/cosmic-rays", 360],
      ["/", 1160],
      ["/orders/PO-1192", 1040],
      ["/orders/PO-1192", 964],
    ] as const) {
      const page = await show(path);
      await page.setViewportSize({ width, height: 900 });
      expect(await past(page), `${path} at ${width}`).toEqual([]);
    }
  });

  it("gives a form without a list beside it all of the page", async () => {
    const page = await show("/samples/new");
    const form = await page.locator(".docket-case").boundingBox();
    expect(form?.width).toBeGreaterThan(1300);
  });
});

describe("Docket: its planes", () => {
  it("can be read on, whatever is pressed, filled in or pointed at there", async () => {
    for (const mode of ["light", "dark"] as const) {
      const page = await show("/team", { mode });
      const weak = await page.evaluate(() => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const pen = canvas.getContext("2d", {
          willReadFrequently: true,
        }) as CanvasRenderingContext2D;
        /** How light the colour is that these values make, painted one over the other in an element. */
        const lightOf = (place: HTMLElement, values: string[]) => {
          pen.clearRect(0, 0, 1, 1);
          for (const value of values) {
            const probe = document.createElement("i");
            probe.style.color = `var(${value})`;
            place.append(probe);
            pen.fillStyle = getComputedStyle(probe).color;
            pen.fillRect(0, 0, 1, 1);
            probe.remove();
          }
          const [red = 0, green = 0, blue = 0] = [...pen.getImageData(0, 0, 1, 1).data].map(
            (part) => {
              const share = part / 255;
              return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
            },
          );
          return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
        };
        type Plane = { name: string; ground: string; marks: Record<string, string> };
        const planes: Plane[] = [
          ...["--case", "--evidence", "--evidence-2", "--waiting"].map((ground) => ({
            name: ground,
            ground,
            marks: {},
          })),
          { name: "frame", ground: "--frame", marks: { "data-plane": "frame" } },
          { name: "over", ground: "--over", marks: { "data-plane": "over" } },
          ...["danger", "warning", "success", "info", "neutral"].map((tone) => ({
            name: tone,
            ground: "--tone",
            marks: { "data-plane": "state", "data-tone": tone },
          })),
        ];
        const inks = ["--text", "--text-2", "--text-3"];
        /** What lies on the plane, and the inks that stand on it. */
        const layers: [string[], string[]][] = [
          [[], inks],
          [["--hover"], ["--text", "--text-2"]],
          // The second of two groups with one state is a tone darker, and can be pointed at.
          [
            ["--hover", "--hover"],
            ["--text", "--text-2"],
          ],
          [["--press"], inks],
          [["--press", "--press-2"], ["--text"]],
          [["--field"], inks],
          [["--chosen"], ["--on-chosen"]],
        ];
        /** A button in the field for files, in a row that is pointed at and in one with a tick. */
        const within = ["--field", "--hover", "--press"].map((below): [string[], string[]] => [
          [below, "--state-press", "--state-press-2"],
          ["--text"],
        ]);
        const found: string[] = [];
        for (const { name, ground, marks } of planes) {
          const place = document.createElement("div");
          for (const [key, value] of Object.entries(marks)) place.setAttribute(key, value);
          document.body.append(place);
          // Files and rows are on the planes of a page and never on that of a state.
          const all = Object.keys(marks).length ? layers : [...layers, ...within];
          for (const [over, read] of all) {
            for (const ink of read) {
              const below = lightOf(place, [ground, ...over]);
              const above = lightOf(place, [ground, ...over, ink]);
              const ratio = (Math.max(below, above) + 0.05) / (Math.min(below, above) + 0.05);
              if (ratio < 4.5)
                found.push(`${ink} on ${[name, ...over].join(" and ")}: ${ratio.toFixed(2)}`);
            }
          }
          place.remove();
        }
        return found;
      });
      expect(weak, mode).toEqual([]);
    }
  });
});
