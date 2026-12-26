import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { exists, files, nameOf, read, root } from "../src/sources/repository.ts";

/**
 * Says which Chinese texts are missing or older than the English ones that they were written to.
 *
 *   pnpm --filter ./site run texts                      lists them
 *   pnpm --filter ./site run texts spec/use.md          notes that this one is up to date now
 */
const wanted = files("{spec,styles/*,trials}/*.md").filter((path) => !path.endsWith("LICENSES.md"));
const done = process.argv.slice(2);
const mark = /^<!-- English: [0-9a-f]+ -->\n+/;

let open = 0;
for (const path of wanted) {
  const chinese = `site/content/zh/${path}`;
  if (!exists(chinese)) {
    open += 1;
    console.log(`missing  ${path}`);
    continue;
  }
  const name = `<!-- English: ${nameOf(read(path))} -->`;
  if (read(chinese).startsWith(name)) continue;
  if (done.includes(path) || done.includes("all")) {
    const text = readFileSync(join(root, chinese), "utf8").replace(mark, "");
    writeFileSync(join(root, chinese), `${name}\n\n${text}`);
  } else {
    open += 1;
    console.log(`older    ${path}`);
  }
}
console.log(open === 0 ? "Every Chinese text is up to date." : `${open} to write.`);
