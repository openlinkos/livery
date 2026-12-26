// Takes a picture of every screen of the page set in every style, light and dark, in both languages,
// and one of every component, so that the site can show many at once without running them. The
// pictures are of the real screens and examples, with their fixed data and without movement.
//
// They are written to `public/assets/shots/<version>/`. The version is made of everything that they
// depend on, so a browser may keep them for ever, and this script has nothing to do when nothing has
// changed. `src/shots.generated.json` says which version there is.
//
//   node scripts/shots.ts            what is missing
//   node scripts/shots.ts --force    all of them
//
// It needs what the packages have built, Chromium of Playwright, and a font with Chinese characters.
// Without Chromium it says so and takes none, so that one can work on the site all the same. A test
// of the site finds a build without them. Without the font it stops: it would draw boxes.
import { createHash } from "node:crypto";
import { existsSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { manifests } from "@openlinkos/livery-pages/manifest";
import { components, hyphenate } from "@openlinkos/livery-spec";
import react from "@vitejs/plugin-react";
import { type Browser, chromium, type Page } from "playwright";
import { build, type Plugin, preview } from "vite";
import { type Kind, kindOfPart, kinds, nameOf, type Picture } from "../src/shots.ts";

/** What a picture shows. */
export interface Look {
  readonly screen: string;
  readonly style: string;
  readonly mode: "light" | "dark";
  readonly language: "en" | "zh-CN";
  readonly density?: "compact";
  readonly direction?: "rtl";
  /** `screen` is the name of a component, and the picture is of its first example. */
  readonly isPart?: true;
}

const site = fileURLToPath(new URL("..", import.meta.url));
const root = join(site, "..");
const styles = globSync("styles/*/manifest.json", { cwd: root }).map((file) =>
  basename(dirname(file)),
);

/** Everything that decides how a picture looks, as one short name. */
function versionOf(): string {
  const hash = createHash("sha256");
  const files = globSync(
    [
      "packages/{livery,spec}/dist/**/*.{js,css}",
      "packages/livery/css/**/*.css",
      "pages/dist/**/*.js",
      "styles/*/dist/{tokens.css,src/**/*.js}",
      "styles/*/css/**/*.css",
      "styles/*/fonts/*",
      "site/scripts/{shots.ts,stage/*}",
      "site/src/{shots,styles}.ts",
      "site/src/components/*",
    ],
    { cwd: root },
  ).sort();
  for (const file of files) hash.update(file).update(readFileSync(join(root, file)));
  return hash.digest("hex").slice(0, 10);
}

interface Shot {
  readonly look: Look;
  readonly kind: Kind;
}

/** All pictures that the site may ask for, those of one look and one window after each other. */
function all(): readonly Shot[] {
  const screens = (manifests[0]?.screens ?? []).map(({ id }) => id);
  const parts = Object.keys(components).map(hyphenate);
  const shots: Shot[] = [];
  for (const kind of Object.keys(kinds) as Kind[]) {
    const { only = screens, extra, isOfPart }: Picture = kinds[kind];
    const shown = isOfPart ? parts.filter((id) => kindOfPart(id) === kind) : only;
    for (const style of [...styles, "base"]) {
      for (const mode of ["light", "dark"] as const) {
        for (const language of ["en", "zh-CN"] as const) {
          // The words of the examples are English on every page.
          if (isOfPart && language !== "en") continue;
          for (const screen of shown) {
            const look = { screen, style, mode, language, ...extra };
            shots.push({ kind, look: isOfPart ? { ...look, isPart: true } : look });
          }
        }
      }
    }
  }
  return shots;
}

/** A font without Chinese draws the same box for every character. */
async function requireChinese(page: Page): Promise<void> {
  const isThere = await page.evaluate(() => {
    const draw = (text: string) => {
      const canvas = new OffscreenCanvas(40, 40);
      const context = canvas.getContext("2d");
      if (!context) return "";
      context.font = "32px sans-serif";
      context.fillText(text, 2, 34);
      return context.getImageData(0, 0, 40, 40).data.join();
    };
    return draw("中") !== draw("文");
  });
  if (!isThere) {
    throw new Error("There is no font with Chinese characters. On Ubuntu: fonts-noto-cjk");
  }
}

async function take(
  browser: Browser,
  origin: string,
  kind: Kind,
  shots: readonly Shot[],
  to: string,
) {
  const { width, height, scales, quality } = kinds[kind];
  const context = await browser.newContext({
    viewport: { width, height },
    reducedMotion: "reduce",
    hasTouch: width < 500,
    isMobile: width < 500,
  });
  const page = await context.newPage();
  await page.goto(origin);
  await requireChinese(page);
  const devtools = await context.newCDPSession(page);
  for (const { look } of shots) {
    await page.evaluate(
      (look) => (window as unknown as { show(look: Look): Promise<void> }).show(look),
      look,
    );
    for (const scale of scales) {
      const { data } = await devtools.send("Page.captureScreenshot", {
        format: "webp",
        quality,
        clip: { x: 0, y: 0, width, height, scale },
      });
      const file = join(to, nameOf(kind, look, Math.round(width * scale)));
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, Buffer.from(data, "base64"));
    }
  }
  await context.close();
}

/** The small Chromium without windows has a path of its own, which Playwright does not tell. */
async function canStart(): Promise<boolean> {
  try {
    await (await chromium.launch()).close();
    return true;
  } catch {
    return false;
  }
}

/** Examples that are about now were opened at the moment that stands still in the pictures. */
const opened: Plugin = {
  name: "opened",
  load: {
    filter: { id: /\/delivery\/opened\.ts$/ },
    handler: () => `export const useOpened = () => ${Date.parse(manifests[0]?.now ?? "")};`,
  },
};

async function run(): Promise<void> {
  const version = versionOf();
  const said = join(site, "src/shots.generated.json");
  const folder = join(site, "public/assets/shots");
  const to = join(folder, version);
  const isDone = existsSync(said) && JSON.parse(readFileSync(said, "utf8")).version === version;
  if (isDone && existsSync(to) && !process.argv.includes("--force")) {
    console.log(`The pictures of the screens are there: ${version}.`);
    return;
  }

  if (!existsSync(chromium.executablePath()) && !(await canStart())) {
    console.warn(
      "No pictures of the screens: Chromium is missing. `pnpm exec playwright install chromium`",
    );
    return;
  }

  const start = Date.now();
  const stage = join(tmpdir(), `livery-stage-${process.pid}`);
  const shared = {
    configFile: false,
    root: join(site, "scripts/stage"),
    logLevel: "error",
  } as const;
  await build({
    ...shared,
    plugins: [react(), opened],
    build: { outDir: stage, emptyOutDir: true, assetsInlineLimit: 0 },
  });
  const server = await preview({ ...shared, build: { outDir: stage }, preview: { port: 0 } });
  const origin = server.resolvedUrls?.local[0] ?? "";
  const browser = await chromium.launch();
  rmSync(folder, { recursive: true, force: true });

  // A page takes the pictures of one style and one window, so that it seldom has to change either.
  const jobs = new Map<string, Shot[]>();
  for (const shot of all()) {
    const { style, mode, language } = shot.look;
    const key = [shot.kind, style, mode, language].join();
    jobs.set(key, [...(jobs.get(key) ?? []), shot]);
  }
  const waiting = [...jobs.values()].sort((one, other) => other.length - one.length);
  const worker = async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      const [first] = job;
      if (first) await take(browser, origin, first.kind, job, to);
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.max(2, cpus().length - 2) }, worker));
  } finally {
    await browser.close();
    await server.close();
    rmSync(stage, { recursive: true, force: true });
  }
  writeFileSync(said, `${JSON.stringify({ version })}\n`);
  const count = globSync("**/*.webp", { cwd: to }).length;
  console.log(
    `Took ${count} pictures in ${Math.round((Date.now() - start) / 1000)} s: ${version}.`,
  );
}

await run();
