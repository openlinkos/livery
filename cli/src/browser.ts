import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser, BrowserType } from "playwright";
import { browserLine } from "./bring.ts";
import { managerOf, type ProjectFile, packageOf, paths } from "./project.ts";
import { UserError } from "./say.ts";

/** Pages could not be looked at, and that is not the same as nothing found. */
export class NotLooked extends UserError {}

async function chromiumOf(root: string): Promise<BrowserType> {
  // Earlier versions of Playwright see what a service worker sends only with this, and nothing may get past `guard`.
  process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS ??= "1";
  for (const name of ["playwright", "@playwright/test", "playwright-core"])
    try {
      const path = createRequire(join(root, "package.json")).resolve(name);
      const found = (await import(pathToFileURL(path).href)) as {
        chromium?: BrowserType;
        default?: { chromium?: BrowserType };
      };
      const chromium = found.chromium ?? found.default?.chromium;
      if (chromium) return chromium;
    } catch {
      // The next name is tried.
    }
  throw new NotLooked(
    `Pages are opened in a browser, and this project has no Playwright. Install it: ${browserLine(root)}`,
  );
}

/**
 * Without this a browser on Linux fits every letter to whole pixels, and a line of text there is some pixels longer
 * or shorter than on another system. What goes past an edge would then depend on the machine.
 */
const wholeLetters = ["--font-render-hinting=none"];
/**
 * A frame is drawn as soon as it is asked for, and not sixty times a second. One page is ready a third sooner. With
 * many pages at once the processor is the limit, and the frames that nobody needs take a quarter of it.
 */
const manyFrames = ["--disable-frame-rate-limit", "--disable-gpu-vsync"];
/** So many pages leave the processor time to spare. */
const few = 3;

/** The browser of Playwright, or the Chrome or Edge of this machine when that one was not downloaded. */
export async function openBrowser(
  root: string,
  pages = Number.POSITIVE_INFINITY,
): Promise<Browser> {
  const args = pages <= few ? [...wholeLetters, ...manyFrames] : wholeLetters;
  const chromium = await chromiumOf(root);
  let first: Error | undefined;
  for (const channel of [undefined, "chrome", "msedge"])
    try {
      return await chromium.launch({ args, ...(channel && { channel }) });
    } catch (error) {
      first ??= error as Error;
    }
  throw new NotLooked(
    /Executable doesn't exist|playwright install/.test(first?.message ?? "")
      ? `Playwright is here, but its browser is not. Install it: ${browserLine(root).split("&& ")[1]}`
      : `The browser did not start: ${first?.message.split("\n")[0]}`,
  );
}

export interface Running {
  /** Without a slash at the end. */
  url: string;
  /** Said in the report, so that nobody wonders which application was looked at. */
  how: string;
  stop: () => void;
}

async function answers(url: string): Promise<boolean> {
  try {
    await fetch(url, { signal: AbortSignal.timeout(4000), headers: { accept: "text/html" } });
    return true;
  } catch {
    return false;
  }
}

const local = /https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\])(?::\d+)?[^\s"'<>]*/;
// biome-ignore lint/suspicious/noControlCharactersInRegex: Servers colour what they print.
const colours = /\u001b\[[\d;]*m/g;

/** What to do when the application was not found. Every command that opens pages takes the address in the same way. */
const again = "then run this command again with --url <address>.";

/** The application: where it was said to run, or started with the script of the project and stopped afterwards. */
export async function runningOf(
  root: string,
  said: string | undefined,
  { url, start }: ProjectFile,
): Promise<Running> {
  const named = said ?? url;
  if (named) {
    const at = named.replace(/\/$/, "");
    if (await answers(at)) return { url: at, how: `at ${at}`, stop: () => undefined };
    if (said || !start)
      throw new NotLooked(`Nothing answers at ${at}. Start the application, ${again}`);
  }
  const scripts = packageOf(root)?.scripts ?? {};
  const script = ["dev", "start", "serve", "preview"].find((one) => scripts[one]);
  const command = start ?? (script && `${managerOf(root)} run ${script}`);
  if (!command)
    throw new NotLooked(
      `package.json has no script that starts the application. Start it yourself, ${again} Or write the command that starts it into ${paths.project} as "start".`,
    );
  const isWindows = process.platform === "win32";
  const child = spawn(command, {
    cwd: root,
    shell: true,
    // A group of its own, so that whatever it starts is stopped with it.
    detached: !isWindows,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, BROWSER: "none", FORCE_COLOR: "0", NO_COLOR: "1" },
  });
  const stop = () => {
    process.off("exit", stop);
    if (child.exitCode !== null || child.pid === undefined) return;
    try {
      if (isWindows) spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
      else process.kill(-child.pid, "SIGTERM");
    } catch {
      // It has stopped by itself.
    }
  };
  process.on("exit", stop);
  let printed = "";
  const found = await new Promise<string | undefined>((done) => {
    const timer = setTimeout(() => done(undefined), 90_000);
    const end = (value?: string) => {
      clearTimeout(timer);
      done(value);
    };
    const listen = (data: Buffer) => {
      printed += data.toString("utf8").replace(colours, "");
      const address = local.exec(printed)?.[0];
      if (address) end(address.replace("0.0.0.0", "localhost").replace(/[/.,)]+$/, ""));
    };
    child.stdout?.on("data", listen);
    child.stderr?.on("data", listen);
    child.on("exit", () => end());
  });
  for (let tries = 0; found && tries < 60; tries++) {
    if (await answers(found)) return { url: found, how: `started with "${command}"`, stop };
    await new Promise((next) => setTimeout(next, 500));
  }
  stop();
  const last = printed.trim().split("\n").slice(-3).join(" / ");
  throw new NotLooked(
    `"${command}" named no address at which the application runs.${last ? ` It said: ${last}` : ""} Start it yourself, ${again}`,
  );
}
