import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { type Mode, openSite, sizes, staged, type Width } from "./browser.ts";

/**
 * Takes a picture of every kind of page of the built site, at 1440 and 390 pixels, light and dark.
 *
 *   pnpm --filter ./site run pictures --out <folder> [--page /zh/styles]
 */
const { values } = parseArgs({
  options: {
    out: { type: "string", default: "pictures" },
    page: { type: "string", multiple: true },
  },
  args: process.argv.slice(2).filter((one) => one !== "--"),
});
const out = resolve(process.env.INIT_CWD ?? ".", values.out);
mkdirSync(out, { recursive: true });

const site = await openSite();
const { siteOf } = await import("../src/site.ts");
const { place } = await import("../src/sources/links.ts");
const { pages } = siteOf();
/** The first page of each kind, and of a kind with parts the first component and the first recipe. */
const kinds = new Map<string, string>();
for (const [address, page] of pages) {
  const kind = [page.type, page.language, "what" in page ? page.what : ""].join(" ");
  if (!kinds.has(kind))
    kinds.set(kind, page.type === "lost" ? place("/nothing-here", page.language) : address);
}
const addresses = values.page ?? [...kinds.values()];

for (const width of Object.keys(sizes).map(Number) as Width[])
  for (const mode of ["light", "dark"] as Mode[]) {
    const context = await site.visit(width, mode, { deviceScaleFactor: width === 390 ? 2 : 1 });
    const page = await context.newPage();
    for (const address of addresses) {
      await page.goto(address);
      await staged(page);
      // Pictures further down are loaded when they come near.
      await page.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 700) {
          window.scrollTo(0, y);
          await new Promise((done) => setTimeout(done, 40));
        }
        window.scrollTo(0, 0);
        // One that is not shown at this width is never loaded.
        const shown = [...document.images].filter((one) => one.checkVisibility());
        await Promise.all(shown.map((one) => one.decode().catch(() => undefined)));
      });
      const name = address.replace(/^\//, "").replaceAll("/", "-") || "home";
      await page.screenshot({ path: join(out, `${name}-${width}-${mode}.png`), fullPage: true });
    }
    await context.close();
  }
await site.close();
console.log(`${addresses.length * 4} pictures in ${out}`);
