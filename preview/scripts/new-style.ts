import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { rowsIn } from "../src/documents.ts";

/**
 * Begins a style: a folder with every file that the specification asks for, none of them filled in, and the
 * example application with no page drawn.
 *
 *   pnpm new-style <name>
 *
 * It also names the style in preview/package.json and preview/src/styles.ts, so that `pnpm dev` shows it.
 */
const root = resolve(import.meta.dirname, "../..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

/** Fills a folder with the start of a style. */
export function start(folder: string, id: string) {
  const name = `${id[0]?.toUpperCase()}${id.slice(1)}`;
  mkdirSync(folder, { recursive: true });
  cpSync(join(root, "preview/start"), folder, {
    recursive: true,
    filter: (path) => !path.includes("node_modules"),
  });
  for (const path of globSync("**/*", { cwd: folder }))
    if (statSync(join(folder, path)).isFile())
      writeFileSync(
        join(folder, path),
        readFileSync(join(folder, path), "utf8")
          .replaceAll("__name__", id)
          .replaceAll("__Name__", name),
      );
  writeFileSync(join(folder, "AUDIT.md"), audit(name));
}

/** The checks of the specification with a line for the result of each. */
function audit(name: string): string {
  const parts = read("spec/checks.md")
    .split(/^## /m)
    .slice(1)
    .map((part) => ({ title: part.split("\n")[0], rows: rowsIn(part) }))
    .filter((part) => part.rows.length > 0);
  return `# ${name}: what the checks found

Version 0.1.0. The numbers are those of [Checks](https://github.com/openlinkos/livery/blob/main/spec/checks.md). Put the result, and whether a script, an agent or a person found it, in the place of "Not done".

${parts
  .map(
    ({ title, rows }) => `## ${title}

| No. | Check | Result | By |
| --- | --- | --- | --- |
${rows
  .map(
    ([number, check = ""]) =>
      `| ${number} | ${check.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")} | Not done | |`,
  )
  .join("\n")}
`,
  )
  .join("\n")}`;
}

/** Adds the style to the two files that name every style. */
function register(id: string) {
  const list = "preview/src/styles.ts";
  const entry = `  {
    id: "${id}",
    name: "${id[0]?.toUpperCase()}${id.slice(1)}",
    load: () => import("@openlinkos/livery-style-${id}/example/index.tsx"),
  },
];`;
  writeFileSync(join(root, list), read(list).replace(/^\];/m, entry));
  const path = "preview/package.json";
  const manifest = JSON.parse(read(path)) as { dependencies: Record<string, string> };
  manifest.dependencies[`@openlinkos/livery-style-${id}`] = "workspace:*";
  manifest.dependencies = Object.fromEntries(
    Object.entries(manifest.dependencies).sort(([one], [other]) => (one < other ? -1 : 1)),
  );
  writeFileSync(join(root, path), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) {
  const [id = ""] = process.argv.slice(2).filter((one) => one !== "--");
  const folder = join(root, "styles", id);
  if (!/^[a-z][a-z0-9]*$/.test(id)) {
    console.error("Say how the style is called: pnpm new-style <name>, one word in small letters.");
    process.exit(1);
  }
  if (existsSync(folder)) {
    console.error(`styles/${id} exists already. pnpm progress ${id} says how far it is.`);
    process.exit(1);
  }
  start(folder, id);
  register(id);
  console.log(`styles/${id} has every file that a style needs, and none is filled in yet.`);
  execFileSync("pnpm", ["install"], { cwd: root, stdio: "inherit" });
  console.log(`
pnpm dev             shows it at http://127.0.0.1:4750/view/${id}/, with what each page is made from
pnpm progress ${id.padEnd(6)} says what is done, what is missing and what comes next
spec/contribute.md   says where to begin, and when a style is complete`);
}
