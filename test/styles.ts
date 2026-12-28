import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/**
 * The styles that a test goes through: every folder below styles/, or the one that LIVERY_STYLE names. That is
 * how `pnpm progress` runs the same tests on a style that is half done.
 */
const only = process.env.LIVERY_STYLE;
export const styles = (
  only
    ? [pathToFileURL(`${only}/`)]
    : readdirSync(new URL("../styles", import.meta.url)).map(
        (id) => new URL(`../styles/${id}/`, import.meta.url),
      )
).map((folder) => {
  const { id, name } = JSON.parse(readFileSync(new URL("style.json", folder), "utf8")) as {
    id: string;
    name: string;
  };
  return { id, name, folder };
});
