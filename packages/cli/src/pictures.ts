// Takes the pictures, looks at each page while it is open, and compares two sets of them.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { layoutProblems } from "@openlinkos/livery-spec/layout";
import { type Browser, openBrowser, type Page } from "./browser.ts";
import { type PageOfProject, type Project, pageFrom, readJson, settingsFile } from "./project.ts";
import { exitCode, Stop } from "./result.ts";
import { serve } from "./serve.ts";
import { type Mode, modes } from "./style-manifest.ts";

/** What is wrong with a page, as far as a browser can tell. */
export interface Trouble {
  /** One of those of `layoutProblems`, or `error`, `missing`, `elsewhere`, `slow`. */
  readonly kind: string;
  readonly what: string;
}

export interface Shot {
  readonly page: string;
  readonly path: string;
  readonly mode: Mode;
  readonly width: number;
  /** The picture, in the folder. */
  readonly file: string;
  readonly problems: readonly Trouble[];
}

export interface Shots {
  /** The moment that every page took for now. */
  readonly now: string;
  readonly browser: string;
  readonly shots: readonly Shot[];
}

export interface Wanted {
  readonly pages: readonly PageOfProject[];
  readonly widths: readonly number[];
  readonly modes: readonly Mode[];
  readonly url?: string | undefined;
  /** Where the pictures go. */
  readonly out: string;
  /** Taken from the pictures that these are compared with. */
  readonly now?: string | undefined;
  readonly tell: (what: string) => void;
}

export const shotsFile = "shots.json";

/** The folder for everything that this command makes, which no repository takes. */
export function ownFolder(root: string, ...names: readonly string[]): string {
  const folder = join(root, ".livery");
  mkdirSync(folder, { recursive: true });
  if (!existsSync(join(folder, ".gitignore"))) writeFileSync(join(folder, ".gitignore"), "*\n");
  return join(folder, ...names);
}

export const shotsIn = (folder: string): Shots | undefined =>
  existsSync(join(folder, shotsFile)) ? readJson(join(folder, shotsFile)) : undefined;

/** The pages to take: those that are named, by name or address, or all of `livery.json`. */
export function pagesFor({ settings }: Project, words: readonly string[]) {
  if (words.length === 0) {
    if (settings.pages.length > 0) return settings.pages;
    const how = `Name them: livery shot / /machines, or as "pages": ["/", "/machines"] in ${settingsFile}`;
    throw new Stop(`${settingsFile} has no pages. ${how}`, exitCode.usage);
  }
  return words.map((word) => {
    const known = settings.pages.find(({ name, path }) => name === word || path === word);
    if (known) return known;
    if (word.startsWith("/")) return pageFrom(word);
    throw new Stop(`${settingsFile} has no page "${word}"`, exitCode.usage);
  });
}

const height = 900;
/** How long a page may take. Afterwards the picture is taken as it is, and the page is reported. */
const patience = 15_000;

async function open(page: Page, address: string, { path, ready }: PageOfProject, mode: Mode) {
  const problems: Trouble[] = [];
  const url = new URL(path, address);
  const report = (kind: string, what: string) => {
    if (!problems.some((one) => one.kind === kind && one.what === what))
      problems.push({ kind, what });
  };
  page.on("console", (message) => {
    // The address that is missing is reported by itself, with its name.
    if (message.type() !== "error" || /Failed to load resource/.test(message.text())) return;
    report("error", message.text().split("\n")[0] ?? "");
  });
  page.on("pageerror", (error) => report("error", String(error).split("\n")[0] ?? ""));
  page.on("response", (response) => {
    if (response.status() < 400 || response.url().endsWith("/favicon.ico")) return;
    report("missing", `${response.status()} for ${response.url().replace(address, "")}`);
  });
  await page.goto(url.href, { waitUntil: "load", timeout: 60_000 });
  // A page that asks its server all the time is never quiet.
  await page.waitForLoadState("networkidle", { timeout: 3000 }).catch(() => {});
  if (ready) {
    await page
      .waitForSelector(ready, { timeout: patience })
      .catch(() => report("slow", `${ready} did not come within ${patience / 1000} seconds`));
  }
  // The mode of the picture, also in a product where a person has chosen one.
  await page.evaluate((mode) => {
    document.documentElement.dataset.mode = mode;
  }, mode);
  await page
    .waitForFunction(
      () =>
        document.fonts.status === "loaded" &&
        !document.querySelector("[data-entering], [data-leaving], [data-busy]"),
      undefined,
      { timeout: 5000 },
    )
    .catch(() => {});
  const arrived = new URL(page.url());
  if (arrived.pathname !== url.pathname) {
    const signIn = /log-?in|sign-?in|auth/i.test(arrived.pathname);
    const how = signIn ? `. "session" in ${settingsFile} signs in` : "";
    report("elsewhere", `the address leads to ${arrived.pathname}${how}`);
  }
  return { problems, report };
}

async function take(browser: Browser, address: string, project: Project, wanted: Wanted) {
  const { pages, widths, out, now = new Date().toISOString() } = wanted;
  const { session } = project.settings;
  const todo = pages.flatMap((page) =>
    widths.flatMap((width) => wanted.modes.map((mode) => ({ page, width, mode }))),
  );
  const shots: Shot[] = new Array(todo.length);
  let next = 0;
  let done = 0;
  const work = async () => {
    for (let at = next; at < todo.length; at = next) {
      next += 1;
      const { page: one, width, mode } = todo[at] as (typeof todo)[number];
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: mode,
        reducedMotion: "reduce",
        ...(session && { storageState: resolve(project.root, session) }),
      });
      const page = await context.newPage();
      await page.clock.setFixedTime(now);
      const { problems, report } = await open(page, address, one, mode);
      const file = `${one.name}.${mode}.${width}.png`;
      await page.screenshot({ path: join(out, file), fullPage: true, animations: "disabled" });
      for (const { kind, text, detail } of await page.evaluate(layoutProblems)) {
        report(kind, `“${text}”: ${detail}`);
      }
      await context.close();
      shots[at] = { page: one.name, path: one.path, mode, width, file, problems };
      done += 1;
      if (done % 20 === 0) wanted.tell(`${done} of ${todo.length} pictures`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, todo.length) }, work));
  return { now, browser: browser.version(), shots };
}

export async function takePictures(project: Project, wanted: Wanted): Promise<Shots> {
  const browser = await openBrowser(project.root);
  try {
    const served = await serve(project, wanted);
    try {
      mkdirSync(wanted.out, { recursive: true });
      // Those of the last time, and nothing else that lies there.
      for (const { file } of shotsIn(wanted.out)?.shots ?? [])
        rmSync(join(wanted.out, file), { force: true });
      wanted.tell(
        `Taking ${wanted.pages.length * wanted.widths.length * wanted.modes.length} pictures`,
      );
      const found = await take(browser, served.address, project, wanted);
      writeFileSync(join(wanted.out, shotsFile), `${JSON.stringify(found, null, 2)}\n`);
      return found;
    } finally {
      served.close();
    }
  } finally {
    await browser.close();
  }
}

/** Two pictures of the same page, and how much of it looks different. */
export interface Compared {
  readonly shot: Shot;
  readonly before: string;
  readonly after: string;
  /** From 0 to 1. What only one of the two has counts as different. */
  readonly differs: number;
}

export async function comparePictures(
  root: string,
  folders: { readonly before: string; readonly after: string },
): Promise<readonly Compared[]> {
  const [before, after] = [shotsIn(folders.before), shotsIn(folders.after)];
  if (!before || !after)
    throw new Stop(`there are no pictures in ${folders.before}`, exitCode.usage);
  const browser = await openBrowser(root);
  try {
    const context = await browser.newContext({
      viewport: { width: 800, height: 600 },
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const compared: Compared[] = [];
    for (const shot of after.shots) {
      if (!before.shots.some(({ file }) => file === shot.file)) continue;
      const [one, other] = [folders.before, folders.after].map((folder) => join(folder, shot.file));
      if (!one || !other || !existsSync(one)) continue;
      const pair = [one, other].map((file) => readFileSync(file).toString("base64"));
      compared.push({ shot, before: one, after: other, differs: await page.evaluate(share, pair) });
    }
    return compared;
  } finally {
    await browser.close();
  }
}

/** Runs in the browser. Two colours that nobody can tell apart are the same. */
async function share(pictures: string[]): Promise<number> {
  const loaded = await Promise.all(
    pictures.map(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      return image;
    }),
  );
  const width = Math.max(...loaded.map((image) => image.width));
  const height = Math.max(...loaded.map((image) => image.height));
  const [a, b] = loaded.map((image) => {
    const context = new OffscreenCanvas(width, height).getContext("2d");
    context?.drawImage(image, 0, 0);
    return context?.getImageData(0, 0, width, height).data;
  });
  if (!a || !b) return 1;
  let different = 0;
  for (let at = 0; at < a.length; at += 4) {
    const apart = Math.max(
      Math.abs((a[at] ?? 0) - (b[at] ?? 0)),
      Math.abs((a[at + 1] ?? 0) - (b[at + 1] ?? 0)),
      Math.abs((a[at + 2] ?? 0) - (b[at + 2] ?? 0)),
      Math.abs((a[at + 3] ?? 0) - (b[at + 3] ?? 0)),
    );
    if (apart > 8) different += 1;
  }
  return different / (width * height);
}

/** Problems by page, those that are the same in light and dark or in several widths once. */
export function troubleIn(shots: readonly Shot[]) {
  const found = new Map<string, { page: string; kind: string; what: string; where: string[] }>();
  for (const { page, mode, width, problems } of shots) {
    for (const { kind, what } of problems) {
      const key = `${page}\n${kind}\n${what}`;
      const known = found.get(key) ?? { page, kind, what, where: [] };
      known.where.push(`${width} ${mode}`);
      found.set(key, known);
    }
  }
  return [...found.values()];
}

/** The widths alone when both modes have it. */
const placesOf = (where: readonly string[], all: number) => {
  const widths = [...new Set(where.map((one) => one.split(" ")[0]))];
  return where.length === widths.length * all ? widths.join(", ") : where.join(", ");
};

export const writeTrouble = (shots: readonly Shot[]) => {
  const all = new Set(shots.map(({ mode }) => mode)).size;
  return troubleIn(shots)
    .map(
      ({ page, kind, what, where }) => `${page} at ${placesOf(where, all)}: ${kind}\n  ${what}\n`,
    )
    .join("");
};

export { modes };
