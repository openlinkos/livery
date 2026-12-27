import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { type Browser, chromium } from "playwright";
import { settled } from "../../preview/scripts/serve.ts";
import { tasks } from "./prepare.ts";
import { repository, run } from "./tools.ts";

const kinds = [
  { name: "1440-light", width: 1440, height: 900, mode: "light", shown: 900 },
  { name: "390-dark", width: 390, height: 844, mode: "dark", shown: 390 },
] as const;
type Kind = (typeof kinds)[number];
const port = 4193;

/** Pictures of the pages of one project, as it is built. */
async function taken(folder: string, browser: Browser): Promise<Map<Kind, Buffer[]>> {
  if (!existsSync(join(folder, "dist"))) {
    const { code, err } = await run(folder, ["pnpm", "run", "build"]);
    if (code !== 0) throw new Error(err);
  }
  const words = ["exec", "vite", "preview", "--port", String(port), "--strictPort"];
  const server = spawn("pnpm", words, { cwd: folder, stdio: "ignore", detached: true });
  const origin = `http://localhost:${port}`;
  try {
    for (let tries = 0; ; tries++) {
      if (await fetch(origin).then(Boolean, () => false)) break;
      if (tries > 100) throw new Error(`${folder} does not start.`);
      await new Promise((done) => setTimeout(done, 100));
    }
    const all = new Map<Kind, Buffer[]>();
    for (const kind of kinds) {
      const { width, height, mode } = kind;
      const context = await browser.newContext({
        viewport: { width, height },
        colorScheme: mode,
        isMobile: width < 500,
        hasTouch: width < 500,
      });
      const page = await context.newPage();
      const pictures: Buffer[] = [];
      for (const path of tasks.pictures) {
        await page.goto(origin + path);
        await settled(page);
        pictures.push(await page.screenshot());
      }
      all.set(kind, pictures);
      await context.close();
    }
    return all;
  } finally {
    if (server.pid) process.kill(-server.pid);
  }
}

/** Puts the pages of several projects beside each other: a project is a column at a desk, and a row on a phone. */
export async function pictures(folders: string[], name: string): Promise<string[]> {
  const browser = await chromium.launch();
  try {
    const all: Map<Kind, Buffer[]>[] = [];
    for (const folder of folders) all.push(await taken(folder, browser));
    const files: string[] = [];
    mkdirSync(join(repository, "trials/pictures"), { recursive: true });
    for (const kind of kinds) {
      const { shown, name: suffix } = kind;
      const isPhone = kind.width < 500;
      const sets = all.map((one) => one.get(kind) ?? []);
      const ordered = isPhone
        ? sets.flat()
        : tasks.pictures.flatMap((_, index) => sets.map((one) => one[index] as Buffer));
      const columns = isPhone ? tasks.pictures.length : folders.length;
      const page = await browser.newPage({
        viewport: { width: columns * (shown + 16) + 16, height: 800 },
      });
      await page.setContent(`<style>
        body { margin: 0; padding: 16px; background: ${isPhone ? "#000" : "#b8b8b8"}; display: grid;
          grid-template-columns: repeat(${columns}, ${shown}px); gap: 16px; width: max-content }
        img { display: block; width: 100% }
      </style>${ordered.map((one) => `<img src="data:image/png;base64,${one.toString("base64")}">`).join("")}`);
      const file = join("trials/pictures", `${name}-${suffix}.jpg`);
      await page.screenshot({
        path: join(repository, file),
        type: "jpeg",
        quality: 80,
        fullPage: true,
      });
      files.push(file);
    }
    return files;
  } finally {
    await browser.close();
  }
}
