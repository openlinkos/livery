// Takes pictures of the screens of the console in this style.
import { fileURLToPath } from "node:url";
import { type Browser, type BrowserContext, chromium, type Page } from "playwright";
import { createServer, type ViteDevServer } from "vite";

/** What a picture shows. */
export interface Look {
  readonly screen: string;
  readonly mode: "light" | "dark";
  readonly locale: "en" | "zh-CN";
  readonly direction: "ltr" | "rtl";
  readonly density: "comfortable" | "compact";
  readonly motion: "none" | "full";
}

export interface Window {
  readonly width: number;
  readonly height: number;
  readonly scale?: number;
}

export const usual = {
  mode: "light",
  locale: "en",
  direction: "ltr",
  density: "comfortable",
  motion: "none",
} as const satisfies Omit<Look, "screen">;

export interface Studio {
  readonly browser: Browser;
  /** The names of all screens. */
  readonly screens: readonly string[];
  open(window: Window, forced?: boolean): Promise<{ page: Page; context: BrowserContext }>;
  close(): Promise<void>;
}

/** Shows a screen in a window that `open` gave. */
export const show = (page: Page, look: Look) =>
  page.evaluate(
    (look) => (window as unknown as { show(look: Look): Promise<void> }).show(look),
    look,
  );

/** Starts the stage and a browser that can open it. It needs what the packages have built. */
export async function studio(): Promise<Studio> {
  const server: ViteDevServer = await createServer({
    configFile: false,
    root: fileURLToPath(new URL("stage", import.meta.url)),
    logLevel: "error",
    server: { port: 0, fs: { strict: false } },
  });
  await server.listen();
  const origin = server.resolvedUrls?.local[0] ?? "";
  const browser = await chromium.launch();

  const open = async ({ width, height, scale = 1 }: Window, forced = false) => {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: scale,
      hasTouch: width < 500,
      isMobile: width < 500,
      ...(forced && { forcedColors: "active" as const }),
    });
    const page = await context.newPage();
    await page.goto(origin, { timeout: 120_000 });
    await page.waitForFunction(() => "show" in window, undefined, { timeout: 120_000 });
    return { page, context };
  };

  const { page, context } = await open({ width: 800, height: 600 });
  const screens = await page.evaluate(
    () => (window as unknown as { screens: readonly string[] }).screens,
  );
  await context.close();
  return {
    browser,
    screens,
    open,
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}
