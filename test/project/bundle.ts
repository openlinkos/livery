import { resolve } from "node:path";
import type { Browser, BrowserContextOptions, Page } from "playwright";
import { build } from "vite";

/** Where each style has what is called by another name in the other. */
const navigation = { ledger: "lib/navigation.ts", docket: "lib/route.ts" };
export type Id = keyof typeof navigation;
export const ids = Object.keys(navigation) as Id[];

/** An application of a project that has a style, as one page that needs no server. */
export async function bundle(id: Id, entry: string): Promise<string> {
  const built = await build({
    root: resolve("test/project"),
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    oxc: { jsx: { runtime: "automatic", development: false } },
    resolve: {
      alias: {
        "style:navigation": resolve("styles", id, navigation[id]),
        "style:link": resolve("styles", id, "components/link.tsx"),
      },
      dedupe: ["react", "react-dom"],
    },
    build: {
      write: false,
      minify: false,
      cssCodeSplit: false,
      lib: { entry: resolve("test/project", entry), formats: ["iife"], name: "app" },
    },
  });
  const files = ([built].flat() as { output: File[] }[]).flatMap((one) => one.output);
  const script = files.find((one) => one.type === "chunk")?.code ?? "";
  const css = files.find((one) => one.fileName.endsWith(".css"))?.source ?? "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body><div id="root"></div><script>${script.replaceAll("</script", "<\\/script")}</script></body></html>`;
}
interface File {
  type: string;
  fileName: string;
  code?: string;
  source?: string | Uint8Array;
}

/** Opens an address of the project, does the work, and fails for every error on the page. */
export async function at(
  browser: Browser,
  { html, address, ...options }: { html: string; address: string } & BrowserContextOptions,
  work: (page: Page) => Promise<void>,
) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  page.setDefaultTimeout(3_000);
  const wrong: string[] = [];
  page.on("pageerror", (error) => wrong.push(String(error)));
  await context.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto(`http://project.example${address}`);
  await work(page).catch((error) => {
    throw wrong.length > 0 ? new Error(wrong.join("\n")) : error;
  });
  if (wrong.length > 0) throw new Error(wrong.join("\n"));
  await context.close();
}
