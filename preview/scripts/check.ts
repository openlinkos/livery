import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { checkStyle } from "../../cli/src/check.ts";
import { checkProject } from "../../cli/src/check-project.ts";
import { textOf } from "../../cli/src/report.ts";
import { styles } from "../src/styles.ts";
import { withPreview } from "./serve.ts";

/**
 * Runs `livery check` on the example application of each style, as a project runs it on its own, and opens
 * everything that can be opened there. It takes some minutes for a style. Whatever is found makes it fail, also
 * what is only to be looked at. The pictures are in .livery/out/check, and it ends with the first style that
 * has a finding, so that they stay there.
 *
 * The folder of a style is checked as well, as `livery check styles/<name>` does it. A style that takes something
 * from the example looks right on these pages, and no project can use it.
 *
 *   pnpm check-styles [style…] [--only /flights,/parts]
 */
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { only: { type: "string" } },
  args: process.argv.slice(2).filter((one) => one !== "--"),
});
const unknown = positionals.filter((one) => !styles.some(({ id }) => id === one));
if (unknown.length > 0) throw new Error(`There is no style ${unknown.join(" and no ")}.`);
const root = fileURLToPath(new URL("../..", import.meta.url));

await withPreview(async ({ origin }) => {
  for (const { id } of styles) {
    if (positionals.length > 0 && !positionals.includes(id)) continue;
    const path = `styles/${id}`;
    const inFolder = checkStyle(join(root, path)).filter((one) => one.found.length > 0);
    if (inFolder.length > 0)
      console.log(
        `\n${id}, its folder\n\n${inFolder
          .flatMap(({ what, found }) => [
            `${found.length} ${what}`,
            ...found.map((one) => `   ${path}/${one.path}:${one.line}  ${one.words}`),
          ])
          .join("\n")}`,
      );
    const { version } = JSON.parse(
      readFileSync(new URL(`../../${path}/style.json`, import.meta.url), "utf8"),
    ) as { version: string };
    const report = await checkProject(
      root,
      {
        livery: version,
        origin: "",
        style: id,
        version,
        spec: 1,
        sha256: "",
        path,
        source: [`${path}/example`],
        replaces: [],
        files: {},
      },
      {
        url: `${origin}/view/${id}`,
        only: values.only?.split(","),
        most: 10_000,
        // The example can have changed in a file that no style names as its source.
        again: true,
      },
    );
    console.log(`\n${id}\n\n${textOf(report, 200)}`);
    // Fewer would mean that the way into the application was not found.
    const states = Number(/ and (\d+) states/.exec(report.verdict)?.[1] ?? 0);
    const isWhole = values.only !== undefined || states > 500;
    if (!isWhole) console.log(`\nOnly ${states} states were opened.`);
    const isClear = report.entries.length === 0 && report.notLooked.length === 0;
    if (isClear && isWhole && inFolder.length === 0) continue;
    process.exitCode = 1;
    return;
  }
});
