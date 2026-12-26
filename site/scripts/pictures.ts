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
import { type BrowserContextOptions, chromium, type Page } from "playwright";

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
}
const desktop = { viewport: { width: 1440, height: 900 } };
const phone = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};
const small = { viewport: { width: 520, height: 325 }, deviceScaleFactor: 1.5 };
const card = { viewport: { width: 1200, height: 630 } };

function wantedOf(style: string): Wanted[] {
  const { components, own } = JSON.parse(
    readFileSync(join(root, `styles/${style}/style.json`), "utf8"),
  ) as Record<"components" | "own", Record<string, unknown>>;
  // A phone is only shown before anything runs, and then it has the first screen of a recipe.
  const firsts = screens.filter(
    (one, index) => screens.findIndex((other) => other.recipe === one.recipe) === index,
  );
  const wanted = (["light", "dark"] as const).flatMap((mode) =>
    [
      ...screens.map((one) => ({ ...one, id: `${one.id}-desktop`, options: desktop })),
      ...firsts.map((one) => ({ ...one, id: `${one.id}-phone`, options: phone })),
      ...Object.keys({ ...components, ...own }).map((name) => ({
        id: `part-${name}-desktop`,
        address: `/parts/${name}`,
        options: small,
      })),
    ].map(({ id, address, options }) => ({
      id: `${id}-${mode}`,
      address,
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
        const waiting = wantedOf(style);
        const work = async () => {
          for (let one = waiting.shift(); one; one = waiting.shift()) {
            const context = await browser.newContext({ ...one.options, reducedMotion: "reduce" });
            const page = await context.newPage();
            await page.goto(`${origin}/view/${style}${one.address}`);
            await still(page);
            const devtools = await context.newCDPSession(page);
            const { data } = await devtools.send("Page.captureScreenshot", {
              format: one.card ? "jpeg" : "webp",
              quality: 82,
            });
            const image = Buffer.from(data, "base64");
            const name = createHash("sha256").update(image).digest("hex").slice(0, 8);
            const file = `${one.id}-${name}.${one.card ? "jpg" : "webp"}`;
            writeFileSync(join(folder, style, file), image);
            const { viewport, deviceScaleFactor = 1 } = one.options;
            pictures[one.id] = {
              file,
              width: (viewport?.width ?? 0) * deviceScaleFactor,
              height: (viewport?.height ?? 0) * deviceScaleFactor,
            };
            await context.close();
          }
        };
        await Promise.all(Array.from({ length: 6 }, work));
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
