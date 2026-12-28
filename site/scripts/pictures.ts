import { createHash } from "node:crypto";
import {
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { screens } from "@openlinkos/livery-example";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import { sheets } from "../src/sources/screens.ts";

/**
 * Pictures of every screen and every component of every style, for the site to show before they run. They
 * are kept in site/pictures until the style or the example changes, and are not in the repository.
 */
const root = fileURLToPath(new URL("../..", import.meta.url));
const folder = join(root, "site/pictures");
const list = join(folder, "index.json");

interface Taken {
  /** The file in site/pictures/<style>. */
  file: string;
  width: number;
  height: number;
}
type Index = Record<string, { of: string; pictures: Record<string, Taken> }>;

const indexOf = (): Index =>
  existsSync(list) ? (JSON.parse(readFileSync(list, "utf8")) as Index) : {};

/** Everything that can change what the pictures of a style show. */
function inputsOf(style: string) {
  const hash = createHash("sha256");
  const files = globSync(
    [
      `styles/${style}/**/*`,
      "example/src/**/*",
      "preview/src/view.tsx",
      "site/scripts/pictures.ts",
      "site/src/sources/screens.ts",
    ],
    { cwd: root, exclude: ["**/node_modules/**", "**/*.md"] },
  ).sort();
  for (const file of files) {
    if (!statSync(join(root, file)).isFile()) continue;
    hash.update(file).update(readFileSync(join(root, file)));
  }
  return hash.digest("hex").slice(0, 16);
}

/** The addresses at which the site has the pictures, and the files that belong there. */
export function picturesOf() {
  const addresses: Record<string, { to: string; width: number; height: number }> = {};
  const files = new Map<string, string>();
  for (const [style, { pictures }] of Object.entries(indexOf()))
    for (const [id, { file, width, height }] of Object.entries(pictures)) {
      const to = `/assets/pictures/${style}-${file}`;
      addresses[`${style}/${id}`] = { to, width, height };
      files.set(to, join(folder, style, file));
    }
  return { addresses, files };
}

interface Wanted {
  id: string;
  address: string;
  options: BrowserContextOptions;
  card?: boolean;
  /** The component of which the picture is a close one. */
  part?: string;
  /** The picture is smaller than the window by this much. */
  scale?: number;
  /** It is not a file of its own, and stands on the sheets that have this screen, in this mode. */
  onSheet?: { screen: string; mode: (typeof modes)[number] };
}
const desktop = { viewport: { width: 1440, height: 900 } };
const phone = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
/** The windows of the demonstration on the first page. In them the application is large enough to be read. */
const demo = { viewport: { width: 1280, height: 832 } };
const demoPhone = { ...phone, viewport: { width: 440, height: 500 } };
const small = { viewport: { width: 520, height: 480 }, deviceScaleFactor: 2 };
const modes = ["light", "dark"] as const;
/** What a component has to have done to it before there is something to see. The names are the vocabulary's. */
const pressed = ["menu", "popover", "select", "combobox", "date-field", "toast"];
const pointedAt = ["tooltip"];
const card = { viewport: { width: 1200, height: 630 } };

function wantedOf(style: string): Wanted[] {
  const { components, own } = JSON.parse(
    readFileSync(join(root, `styles/${style}/style.json`), "utf8"),
  ) as Record<"components" | "own", Record<string, unknown>>;
  // A phone is only shown before anything runs, and then it has the first screen of a recipe.
  const firsts = screens.filter(
    (one, index) => screens.findIndex((other) => other.recipe === one.recipe) === index,
  );
  const wanted = modes.flatMap((mode) =>
    [
      ...screens.map((one) => ({ ...one, id: `${one.id}-desktop`, options: desktop })),
      ...screens.map((one) => ({
        ...one,
        id: `${one.id}-small`,
        options: desktop,
        scale: 1 / 4,
        onSheet: { screen: one.id, mode },
      })),
      ...firsts.map((one) => ({ ...one, id: `${one.id}-phone`, options: phone })),
      // The demonstration begins with the first screen. On the card of a style it stands at half the size, with a
      // phone in front of it.
      ...screens.slice(0, 1).flatMap((one) => [
        { ...one, id: `${one.id}-demo`, options: demo },
        { ...one, id: `${one.id}-demo-phone`, options: demoPhone },
        { ...one, id: `${one.id}-half`, options: desktop, scale: 1 / 2 },
        { ...one, id: `${one.id}-hand`, options: phone, scale: 1 / 3 },
      ]),
      ...Object.keys({ ...components, ...own }).map((name) => ({
        id: `part-${name}-desktop`,
        address: `/parts/${name}`,
        options: small,
        part: name,
      })),
    ].map(({ id, address, options, ...one }) => ({
      id: `${id}-${mode}`,
      address,
      ...("scale" in one && { scale: Number(one.scale) }),
      ...("onSheet" in one && { onSheet: one.onSheet as Wanted["onSheet"] }),
      ...("part" in one && { part: one.part }),
      options: { ...options, colorScheme: mode },
    })),
  );
  return [
    ...wanted,
    {
      id: "card",
      address: screens[0]?.address ?? "/",
      options: { ...card, colorScheme: "light" },
      card: true,
    },
  ];
}

/** Waits until nothing on the page moves any more. */
async function still(page: Page) {
  await page.locator("main:visible, [role=dialog]:visible, form:visible").first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((one) => one.timeline === document.timeline)
        .filter((one) => Number.isFinite(one.effect?.getTiming().iterations ?? 1))
        .map((one) => one.finished.catch(() => undefined)),
    );
    // A component that shows a running page has one more to wait for.
    for (const frame of document.querySelectorAll("iframe"))
      for (let turn = 0; turn < 60 && !frame.hasAttribute("data-ready"); turn++)
        await new Promise((done) => setTimeout(done, 50));
  });
  await page.waitForTimeout(150);
}

/** Does to a component what a person does, so that the picture shows more than a button. */
async function operate(page: Page, part: string) {
  const control = page.locator("main button:visible, main input:visible").first();
  if (pressed.includes(part)) await control.click();
  else if (pointedAt.includes(part)) await control.hover();
  else return;
  await page.waitForTimeout(700);
  await still(page);
}

/** The part of the window that the component fills, with some room, in the shape of the pictures of screens. */
async function closeUp(page: Page) {
  const { left, top, right, bottom, width, height } = await page.evaluate(() => {
    const { innerWidth: width, innerHeight: height } = window;
    const boxes: DOMRect[] = [];
    for (const one of document.body.querySelectorAll("*")) {
      if (!one.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const box = one.getBoundingClientRect();
      // What is only for a screen reader is a pixel wide, and its text is not.
      if (box.width <= 1 || box.height <= 1) continue;
      const look = getComputedStyle(one);
      const drawn =
        one.matches("svg, img, iframe, input, textarea") ||
        look.backgroundColor !== "rgba(0, 0, 0, 0)" ||
        look.backgroundImage !== "none" ||
        look.borderTopWidth !== "0px" ||
        look.borderBottomWidth !== "0px" ||
        look.boxShadow !== "none";
      if (drawn && !(box.width >= width && box.height >= height)) boxes.push(box);
      for (const node of one.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        boxes.push(...range.getClientRects());
      }
    }
    const seen = boxes.filter((box) => box.right > 0 && box.bottom > 0 && box.left < width);
    return {
      left: Math.max(0, Math.min(...seen.map((box) => box.left))),
      top: Math.max(0, Math.min(...seen.map((box) => box.top))),
      right: Math.min(width, Math.max(...seen.map((box) => box.right))),
      bottom: Math.min(height, Math.max(...seen.map((box) => box.bottom))),
      width,
      height,
    };
  });
  const room = 28;
  const wide = Math.min(
    width,
    Math.max(280, right - left + 2 * room, ((bottom - top + 2 * room) * 8) / 5),
  );
  const high = (wide * 5) / 8;
  // What is higher than the picture is shown from its top.
  const y = bottom - top + room > high ? top - room : (top + bottom - high) / 2;
  return {
    x: Math.max(0, Math.min(width - wide, (left + right - wide) / 2)),
    y: Math.max(0, Math.min(height - high, y)),
    width: wide,
    height: high,
  };
}

/** Puts small pictures into one, each below the one before. */
async function joined(browser: Browser, pictures: string[]) {
  const { width, height } = desktop.viewport;
  const size = { width: width / 4, height: (height / 4) * pictures.length };
  const page = await browser.newPage({ viewport: size });
  await page.setContent(
    `<style>body{margin:0}img{display:block}</style>${pictures.map((one) => `<img src="data:image/png;base64,${one}">`).join("")}`,
  );
  await page.evaluate(() => Promise.all(Array.from(document.images, (one) => one.decode())));
  const devtools = await page.context().newCDPSession(page);
  const { data } = await devtools.send("Page.captureScreenshot", { format: "webp", quality: 82 });
  await page.close();
  return { image: Buffer.from(data, "base64"), ...size };
}

/** Takes the pictures of the styles whose files have changed. `origin` serves the views. */
export async function takePictures(origin: string, styles: string[]) {
  const index = indexOf();
  const stale = styles.filter((style) => index[style]?.of !== inputsOf(style));
  for (const gone of Object.keys(index).filter((style) => !styles.includes(style))) {
    delete index[gone];
    rmSync(join(folder, gone), { recursive: true, force: true });
  }
  if (stale.length > 0) {
    const browser = await chromium.launch();
    try {
      for (const style of stale) {
        rmSync(join(folder, style), { recursive: true, force: true });
        mkdirSync(join(folder, style), { recursive: true });
        const pictures: Record<string, Taken> = {};
        const keep = (id: string, image: Buffer, type: string, width: number, height: number) => {
          const name = createHash("sha256").update(image).digest("hex").slice(0, 8);
          const file = `${id}-${name}.${type}`;
          writeFileSync(join(folder, style, file), image);
          pictures[id] = { file, width: Math.round(width), height: Math.round(height) };
        };
        const small = new Map<string, string>();
        const waiting = wantedOf(style);
        const work = async () => {
          for (let one = waiting.shift(); one; one = waiting.shift()) {
            const context = await browser.newContext({ ...one.options, reducedMotion: "reduce" });
            const page = await context.newPage();
            await page.goto(`${origin}/view/${style}${one.address}`);
            await still(page);
            if (one.part) await operate(page, one.part);
            const { viewport, deviceScaleFactor = 1 } = one.options;
            const all = { x: 0, y: 0, width: 0, height: 0, ...viewport };
            const clip = one.part ? await closeUp(page) : all;
            // The browser leaves the density of the screen out of the picture, unless it is in its scale.
            const scale = deviceScaleFactor * (one.scale ?? 1);
            const devtools = await context.newCDPSession(page);
            const { data } = await devtools.send("Page.captureScreenshot", {
              ...(one.onSheet
                ? { format: "png" }
                : { format: one.card ? "jpeg" : "webp", quality: 82 }),
              clip: { ...clip, scale },
            });
            await context.close();
            if (one.onSheet) {
              small.set(`${one.onSheet.screen}-${one.onSheet.mode}`, data);
              continue;
            }
            keep(
              one.id,
              Buffer.from(data, "base64"),
              one.card ? "jpg" : "webp",
              clip.width * scale,
              clip.height * scale,
            );
          }
        };
        await Promise.all(Array.from({ length: 6 }, work));
        for (const mode of modes)
          for (const [name, on] of Object.entries(sheets)) {
            const all = on.map((screen) => small.get(`${screen}-${mode}`) ?? "");
            const { image, width, height } = await joined(browser, all);
            keep(`${name}-sheet-${mode}`, image, "webp", width, height);
          }
        index[style] = {
          of: inputsOf(style),
          pictures: Object.fromEntries(
            Object.entries(pictures).sort(([one], [other]) => one.localeCompare(other)),
          ),
        };
        console.log(`${Object.keys(pictures).length} pictures of ${style}`);
      }
    } finally {
      await browser.close();
    }
  }
  mkdirSync(folder, { recursive: true });
  writeFileSync(list, `${JSON.stringify(index, null, 2)}\n`);
}
