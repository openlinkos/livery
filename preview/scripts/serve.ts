import { fileURLToPath } from "node:url";
import { type BrowserContext, type BrowserContextOptions, chromium, type Page } from "playwright";
import { preview } from "vite";

export const sizes = {
  1440: { width: 1440, height: 900 },
  390: { width: 390, height: 844 },
};
export type Width = keyof typeof sizes;
export type Mode = "light" | "dark";

export interface Served {
  origin: string;
  open: (width: Width, mode: Mode, options?: BrowserContextOptions) => Promise<BrowserContext>;
  close: () => Promise<void>;
}

/** Serves the built preview and opens a browser. */
export async function servePreview(): Promise<Served> {
  const server = await preview({
    root: fileURLToPath(new URL("..", import.meta.url)),
    preview: { port: 4751, strictPort: false },
    logLevel: "warn",
  });
  const origin = server.resolvedUrls?.local[0]?.replace(/\/$/, "");
  if (!origin) throw new Error("The preview did not start.");
  const browser = await chromium.launch();
  return {
    origin,
    open: (width, mode, options) =>
      browser.newContext({
        viewport: sizes[width],
        colorScheme: mode,
        reducedMotion: "reduce",
        deviceScaleFactor: 2,
        isMobile: width === 390,
        hasTouch: width === 390,
        ...options,
      }),
    close: async () => {
      await browser.close();
      await server.close();
    },
  };
}

/** Does the work with a preview, and closes it whatever comes of the work. */
export async function withPreview(work: (served: Served) => Promise<void>) {
  const served = await servePreview();
  try {
    await work(served);
  } finally {
    await served.close();
  }
}

/** Waits until a screen stands still: its fonts are there and nothing on it moves. */
export async function settled(page: Page) {
  await page.locator("h1:visible, [role=dialog]:visible").first().waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    // An animation that follows the scrolling, or that goes on for as long as something is live, has no end.
    const ending = document
      .getAnimations()
      .filter(
        (one) =>
          one.timeline === document.timeline && one.effect?.getTiming().iterations !== Infinity,
      );
    await Promise.all(ending.map((one) => one.finished.catch(() => undefined)));
  });
  await page.waitForTimeout(120);
}
