// The browser of the project. Playwright is not among the packages of this command: whoever wants no
// pictures does not get it, and nobody gets a browser that they did not ask for.
import { createRequire } from "node:module";
import { join } from "node:path";
import { managerOf } from "./packages.ts";
import { installed } from "./project.ts";
import { Stop } from "./result.ts";

// As much of Playwright as is used here, because its types are not there without it.
export interface Page {
  goto(url: string, options: { waitUntil: "load"; timeout: number }): Promise<unknown>;
  waitForLoadState(state: "networkidle", options: { timeout: number }): Promise<void>;
  waitForSelector(selector: string, options: { timeout: number }): Promise<unknown>;
  waitForFunction(
    ask: () => boolean,
    given: undefined,
    options: { timeout: number },
  ): Promise<unknown>;
  evaluate<Answer>(ask: () => Answer): Promise<Awaited<Answer>>;
  evaluate<Given, Answer>(ask: (given: Given) => Answer, given: Given): Promise<Awaited<Answer>>;
  screenshot(options: {
    path: string;
    fullPage: boolean;
    animations: "disabled";
  }): Promise<unknown>;
  url(): string;
  on(event: "console", say: (message: { type(): string; text(): string }) => void): void;
  on(event: "pageerror", say: (error: Error) => void): void;
  on(event: "response", say: (response: { status(): number; url(): string }) => void): void;
  readonly clock: { setFixedTime(time: string): Promise<void> };
}

export interface Context {
  newPage(): Promise<Page>;
  close(): Promise<void>;
}

export interface Browser {
  newContext(options: {
    viewport: { width: number; height: number };
    colorScheme: "light" | "dark";
    reducedMotion: "reduce";
    storageState?: string;
  }): Promise<Context>;
  version(): string;
  close(): Promise<void>;
}

interface Playwright {
  readonly chromium: { launch(options?: { channel: string }): Promise<Browser> };
}

const names = ["playwright", "@playwright/test", "playwright-core"];

/** Starts the browser that is there. Without one it says how to get it, and fetches nothing. */
export async function openBrowser(root: string): Promise<Browser> {
  const { exec } = managerOf(root);
  const name = names.find((one) => installed(root, one));
  if (!name) {
    throw new Stop(`pictures need Playwright, and this project does not have it. Add the package playwright for
development, and fetch its browser, about 150 MB: ${exec} playwright install chromium`);
  }
  const { chromium } = createRequire(join(root, "package.json"))(name) as Playwright;
  try {
    return await chromium.launch();
  } catch (error) {
    const why = (error as Error).message.split("\n")[0] ?? "";
    // The one that a person has installed does as well.
    const own = await chromium.launch({ channel: "chrome" }).catch(() => undefined);
    if (own) return own;
    if (!/Executable doesn't exist/i.test(why))
      throw new Stop(`the browser does not start: ${why}`);
    throw new Stop(`Playwright has no browser yet, and there is no Chrome. This fetches one, about 150 MB:
${exec} playwright install chromium`);
  }
}
