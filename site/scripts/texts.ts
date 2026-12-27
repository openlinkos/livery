import { follows, waiting } from "../src/sources/chinese.ts";

/**
 * Says which Chinese texts are missing or older than the English ones that they were written to.
 *
 *   pnpm --filter ./site run texts                      lists them
 *   pnpm --filter ./site run texts spec/use.md          notes that this one is up to date now
 */
const done = process.argv.slice(2);
for (const { path, state } of waiting())
  if (state === "older" && (done.includes(path) || done.includes("all"))) follows(path);

const open = waiting();
for (const { path, state } of open) console.log(`${state.padEnd(8)} ${path}`);
console.log(open.length === 0 ? "Every Chinese text is up to date." : `${open.length} to write.`);
