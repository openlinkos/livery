// The code of a screen of the page sets, as text: for an agent that starts from a page that is there.
import { globSync, readFileSync } from "node:fs";
import { basename, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../pages/src/", import.meta.url));

/** A file of the page sets, and those of `pages/` that it uses, the one that says most first. */
function filesOf(file: string, found = new Set<string>()): Set<string> {
  const text = readFileSync(join(root, file), "utf8");
  for (const [, to = ""] of text.matchAll(/ from "(\.\.?\/[^"]+\.tsx)"/g)) {
    const next = posix.join(posix.dirname(file), to);
    if (!/^[\w-]+\/pages\//.test(next) || found.has(next)) continue;
    found.add(next);
    filesOf(next, found);
  }
  return found;
}

/** The files that a screen is written in, such as `console` and `machines.failed`. */
export function codeOf(set: string, screen: string): readonly { file: string; code: string }[] {
  const key = new RegExp(`^  "?${screen.replaceAll(".", "\\.")}"?: `, "m");
  const shown = globSync(`${set}/screens/*.tsx`, { cwd: root }).find((file) =>
    key.test(readFileSync(join(root, file), "utf8")),
  );
  if (!shown) throw new Error(`no file of ${set}/screens has the screen ${screen}`);
  return [...filesOf(shown), shown].map((file) => ({
    file: `${basename(posix.dirname(file))}/${basename(file)}`,
    code: readFileSync(join(root, file), "utf8").trimEnd(),
  }));
}
