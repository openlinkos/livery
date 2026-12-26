import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { screens } from "@openlinkos/livery-example";
import { styles } from "../src/styles.ts";
import { type Mode, settled, sizes, type Width, withPreview } from "./serve.ts";

/**
 * Takes a picture of every screen of the example in every style, at 1440 and 390 pixels, light and dark.
 *
 *   pnpm pictures --out <folder> [--style ledger] [--screen flights]
 *
 * <style>-<screen>-<width>-<mode>.png is what the window shows. A page that is longer than its window has a
 * second picture of all of it in the folder "whole".
 *
 *   pnpm pictures --examples
 *
 * writes a few of them into example/pictures/ of each style. They go with the command, for a reader who cannot
 * run the example.
 */
const { values } = parseArgs({
  options: {
    out: { type: "string", default: "pictures" },
    style: { type: "string" },
    screen: { type: "string" },
    examples: { type: "boolean" },
  },
  args: process.argv.slice(2).filter((one) => one !== "--"),
});
const out = resolve(process.env.INIT_CWD ?? ".", values.out);
if (!values.examples) await mkdir(join(out, "whole"), { recursive: true });
/** One page of each kind, and on a phone those that change most. */
const chosen: Record<string, string[]> = {
  "1440-light": ["overview", "experiments", "experiment", "experiment-form", "settings", "public"],
  "1440-dark": ["experiments", "experiment"],
  "390-light": ["overview", "experiments", "experiment"],
};

let taken = 0;
await withPreview(async ({ origin, open }) => {
  for (const width of Object.keys(sizes).map(Number) as Width[])
    for (const mode of ["light", "dark"] as Mode[]) {
      const context = await open(width, mode);
      const page = await context.newPage();
      page.on("pageerror", (error) => {
        throw error;
      });
      for (const style of styles.filter((one) => !values.style || one.id === values.style))
        for (const screen of screens.filter((one) => !values.screen || one.id === values.screen)) {
          if (values.examples && !chosen[`${width}-${mode}`]?.includes(screen.id)) continue;
          await page.goto(`${origin}/view/${style.id}${screen.address}`);
          await settled(page);
          if (values.examples) {
            const folder = resolve(
              import.meta.dirname,
              `../../styles/${style.id}/example/pictures`,
            );
            await mkdir(folder, { recursive: true });
            await page.screenshot({
              path: join(folder, `${screen.id}-${width}-${mode}.jpg`),
              type: "jpeg",
              quality: 72,
              scale: "css",
            });
            taken += 1;
            continue;
          }
          const name = `${style.id}-${screen.id}-${width}-${mode}.png`;
          await page.screenshot({ path: join(out, name) });
          const longer = await page.evaluate(
            () => document.documentElement.scrollHeight > window.innerHeight + 4,
          );
          if (longer && screen.recipe !== "form")
            await page.screenshot({ path: join(out, "whole", name), fullPage: true });
          taken += 1;
        }
      await context.close();
    }
});
console.log(`${taken} pictures in ${values.examples ? "the examples of the styles" : out}`);
