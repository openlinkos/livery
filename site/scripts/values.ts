// Reads what each style decides, in light and in dark, so that the site can say a value beside what it
// does, what the conformance suite last said about the style, and what `livery find` answers. It reads
// what the build of the packages has written, and runs before the build of the site.
import { spawnSync } from "node:child_process";
import { globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { question } from "../src/start/question.ts";
import { results } from "./measure.ts";

const root = fileURLToPath(new URL("../..", import.meta.url));
const out = join(root, "site/src/values");

/** A rule or an at-rule: what stands before the brace, and what stands in it. */
interface Block {
  readonly head: string;
  /** Left out for a statement that ends with a semicolon, such as `@import`. */
  readonly body?: string;
}

/** Splits a sheet at its outermost braces. Comments are gone, and strings are left alone. */
function blocksOf(css: string): readonly Block[] {
  const blocks: Block[] = [];
  let start = 0;
  let open = -1;
  let depth = 0;
  for (let index = 0; index < css.length; index++) {
    const sign = css[index];
    if (sign === '"' || sign === "'") {
      do index += css[index] === "\\" ? 2 : 1;
      while (index < css.length && css[index] !== sign);
    } else if (sign === ";" && depth === 0) {
      blocks.push({ head: css.slice(start, index).trim() });
      start = index + 1;
    } else if (sign === "{") {
      if (depth++ === 0) open = index;
    } else if (sign === "}" && --depth === 0) {
      blocks.push({ head: css.slice(start, open).trim(), body: css.slice(open + 1, index) });
      start = index + 1;
    }
  }
  return blocks;
}

/** A sheet with everything that it imports, without comments. */
function read(file: string): string {
  const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  return blocksOf(css)
    .map(({ head, body }) => {
      if (body !== undefined) return `${head}{${body}}`;
      const [, name = ""] = /^@import\s+"([^"]+)"$/.exec(head) ?? [];
      if (name.startsWith(".")) return read(resolve(dirname(file), name));
      if (name === "@openlinkos/livery/layers.css") return "";
      throw new Error(`${file} has a statement that this script does not know: ${head}`);
    })
    .join("\n");
}

const selectorsOf = (head: string) =>
  head.split(/,(?![^(]*\))/).map((selector) => selector.trim().replace(/\s+/g, " "));

/** The values of a style in light, in dark and with less room, to say them beside what they do. */
function valuesOf(sheet: string) {
  type Look = "light" | "dark" | "compact";
  const found: Record<Look, Record<string, string>> = { light: {}, dark: {}, compact: {} };
  const note = (body: string, ...modes: readonly Look[]) => {
    for (const [, role = "", value = ""] of body.matchAll(/--lv-([\w-]+):\s*([^;]+);/g)) {
      for (const mode of modes) found[mode][role] = value.replace(/\s+/g, " ").trim();
    }
  };
  const walk = (css: string) => {
    for (const { head, body } of blocksOf(css)) {
      if (body === undefined) continue;
      const selectors = head.startsWith("@") ? [] : selectorsOf(head);
      if (head.startsWith("@layer")) walk(body);
      else if (selectors.includes(":root")) note(body, "light", "dark");
      else if (selectors.includes('[data-mode="light"]')) note(body, "light");
      else if (selectors.includes('[data-mode="dark"]')) note(body, "dark");
      else if (selectors.includes('[data-density="compact"]')) note(body, "compact");
    }
  };
  walk(read(join(root, sheet)));
  return found;
}

const write = (name: string, sheet: string) =>
  writeFileSync(join(out, `${name}.generated.json`), `${JSON.stringify(valuesOf(sheet))}\n`);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const file of globSync("styles/*/manifest.json", { cwd: root })) {
  const name = basename(dirname(file));
  write(name, `styles/${name}/css/style.css`);
}
// What Livery looks like without a style: only values.
write("base", "packages/livery/dist/baseline-tokens.css");
writeFileSync(
  join(root, "site/src/style/measured.generated.json"),
  `${JSON.stringify(results())}\n`,
);

const command = join(root, "packages/cli/bin/livery.js");
const found = spawnSync(process.execPath, [command, "find", ...question.split(" ")], {
  encoding: "utf8",
});
if (found.status !== 0) throw new Error(`livery find ${question}: ${found.stderr}`);
writeFileSync(
  join(root, "site/src/start/found.generated.json"),
  `${JSON.stringify({ said: found.stdout })}\n`,
);
