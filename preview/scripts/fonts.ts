import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The rules of the fonts of a style, with the files in them, for a page that does not serve them. They can stand in
 * any file of `values/`. A style that takes the fonts of the system has none.
 */
export const fontsIn = (folder: string): string =>
  globSync("values/*.css", { cwd: folder })
    .sort()
    .flatMap(
      (path) => readFileSync(join(folder, path), "utf8").match(/@font-face\s*\{[^}]*\}/g) ?? [],
    )
    .join("\n")
    .replace(
      /url\(\s*["']?\.\.\/(fonts\/[^"')]+)["']?\s*\)/g,
      (_, path: string) =>
        `url("data:font/woff2;base64,${readFileSync(join(folder, path)).toString("base64")}")`,
    );
