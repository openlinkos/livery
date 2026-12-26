// Writes what follows from the files that exist, so that nobody has to edit a list.
//
//   node scripts/generate.ts           everything
//   node scripts/generate.ts --code    only the files that are not committed; every build does this
//   node scripts/generate.ts --check   changes no document, and fails when one is out of date
//
// A component is there as soon as its folder in packages/spec/src/components is there. The lists of
// components, of suites, of style sheets and of examples are written from that and are not committed,
// so two people who add components never change the same file.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { glyphs } from "./glyphs.ts";
import { snippets } from "./snippets.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const mode = process.argv[2];

const written = "// Written by scripts/generate.ts. Not committed.\n";

const folders = readdirSync(`${root}packages/spec/src/components`, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(({ name }) => name)
  .sort();

/** `text-input` is `TextInput`, and its definition is `textInput`. */
const pascal = (folder: string) =>
  folder.replace(/(^|-)([a-z])/g, (_, _dash, letter) => letter.toUpperCase());
/** Words of the language cannot name a definition: that of `Switch` is `switchControl`. */
const reserved = new Set(
  (
    "await break case catch class const continue debugger default delete do else enum export " +
    "extends false finally for function if import in instanceof new null return super switch this " +
    "throw true try typeof var void while with yield"
  ).split(" "),
);
const camel = (folder: string) => {
  const name = folder.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  return reserved.has(name) ? `${name}Control` : name;
};

function write(file: string, content: string): void {
  const path = root + file;
  if (existsSync(path) && readFileSync(path, "utf8") === content) return;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

/** Where its functions are: beside it when a server may call them, in its own file when not. */
const fileOfFunctions = (folder: string) =>
  existsSync(`${root}packages/livery/src/components/${folder}/functions.ts`)
    ? "functions.ts"
    : `${pascal(folder)}.tsx`;

const lines = (template: (folder: string) => string) => folders.map(template).join("\n");

/** The names of the functions beside each component that has some. */
async function functionsOf(): Promise<ReadonlyMap<string, readonly string[]>> {
  const found = new Map<string, readonly string[]>();
  for (const folder of folders) {
    const file = `${root}packages/spec/src/components/${folder}/definition.ts`;
    if (!existsSync(file)) continue;
    const definition = (await import(pathToFileURL(file).href))[camel(folder)];
    const names = Object.keys(definition?.functions ?? {});
    if (names.length > 0) found.set(folder, names);
  }
  return found;
}

/** The types that a component exports beside its props, such as `TableColumn`. */
const typesOf = (folder: string): readonly string[] => {
  const file = `${root}packages/spec/src/components/${folder}/definition.ts`;
  if (!existsSync(file)) return [];
  return [...readFileSync(file, "utf8").matchAll(/^export (?:type|interface) (\w+)/gm)]
    .map(([, name = ""]) => name)
    .filter((name) => name !== `${pascal(folder)}Props` && name !== `${pascal(folder)}Functions`);
};

async function writeCode(): Promise<void> {
  const functions = await functionsOf();
  const withFunctions = [...functions.keys()];
  const names = [...functions.values()].flat();
  write(
    "packages/spec/src/components.generated.ts",
    `${written}import type { ComponentType } from "react";
import type { MotionFunctions } from "./motion.ts";
${lines((f) => `import { ${camel(f)}, ${functions.has(f) ? `type ${pascal(f)}Functions, ` : ""}type ${pascal(f)}Props } from "./components/${f}/definition.ts";`)}

${lines((f) => `export * from "./components/${f}/definition.ts";`)}

/** Every component that is specified, under its name. */
export const components = {
${lines((f) => `  ${pascal(f)}: ${camel(f)},`)}
} as const;

export type ComponentName = keyof typeof components;

/** What an implementation has to export: every component, with exactly the specified props. */
export interface Implementation {
${lines((f) => `  readonly ${pascal(f)}: ComponentType<${pascal(f)}Props>;`)}
}

/** The functions that an implementation has to export beside the components. */
export interface Functions extends ${[...withFunctions.map((f) => `${pascal(f)}Functions`), "MotionFunctions"].join(", ")} {}
`,
  );
  write(
    "packages/conformance/src/suites.generated.ts",
    `${written}${lines((f) => `import { ${camel(f)}Suite } from "./components/${f}.ts";`)}

/** The suite of every component, under the name of its definition. */
export const suites = {
${lines((f) => `  ${camel(f)}: ${camel(f)}Suite,`)}
};
`,
  );
  write(
    "packages/livery/src/components.generated.ts",
    `${written}import type { Functions, Implementation } from "@openlinkos/livery-spec/runtime";
${lines((f) => `import { ${pascal(f)} } from "./components/${f}/${pascal(f)}.tsx";`)}
${withFunctions.map((f) => `import { ${functions.get(f)?.join(", ")} } from "./components/${f}/${fileOfFunctions(f)}";`).join("\n")}
import { settle } from "./foundation/motion/running.ts";

export type {
${lines((f) => [`${pascal(f)}Props`, ...typesOf(f)].map((name) => `  ${name},`).join("\n"))}
} from "@openlinkos/livery-spec/runtime";
export { ${names.join(", ")} };
export {
${lines((f) => `  ${pascal(f)},`)}
};

/** Every component by name. It does not compile while a specified component is missing. */
export const implementation: Implementation = {
${lines((f) => `  ${pascal(f)},`)}
};

/** The functions beside them, for the conformance suite. A project imports each by its name. */
export const functions: Functions = { ${[...names, "settle"].join(", ")} };
`,
  );
  write(
    "packages/livery/css/components.generated.css",
    `/* Written by scripts/generate.ts. Not committed. */
${lines((f) => `@import "./components/${f}.css";`)}
`,
  );
  write(
    "site/src/examples.generated.ts",
    `${written}import type { ComponentName } from "@openlinkos/livery-spec";
import type { Example } from "./example.ts";

/** The examples of a component, each in a file of its own that is loaded when it is looked at. */
export const examples: Readonly<
  Record<ComponentName, () => Promise<{ readonly examples: readonly Example[] }>>
> = {
${lines((f) => `  ${pascal(f)}: () => import("./components/${f}.tsx"),`)}
};
`,
  );
  write(
    "packages/livery/src/foundation/glyphs.generated.ts",
    `${written}// The drawings are from Lucide, see THIRD-PARTY.md.
import type { IconSet } from "@openlinkos/livery-spec";

/** The icons that are used until a style brings its own. */
export const neutralIcons: IconSet = ${JSON.stringify(glyphs(root), null, 2)};
`,
  );
}

/** A file for each component, and one for the base as a style, because files run at the same time. */
function writeConformance(): void {
  const folder = "packages/livery/test/conformance.generated";
  rmSync(root + folder, { recursive: true, force: true });
  const file = (only: string) => `${written}import "@openlinkos/livery/base.css";
import { runConformance } from "@openlinkos/livery-conformance";
import { base } from "../base.tsx";

runConformance(base, { only: "${only}" });
`;
  write(`${folder}/style.browser.test.ts`, file("style"));
  for (const f of folders) write(`${folder}/${f}.browser.test.ts`, file(pascal(f)));
}

/** Every ```tsx block of the documentation, as a file that the type checker reads. */
async function writeSnippets(): Promise<void> {
  const folder = "packages/livery/test/docs.generated";
  rmSync(root + folder, { recursive: true, force: true });
  const functions = [...(await functionsOf()).values()].flat();
  const others = [...functions, ...folders.flatMap(typesOf)];
  for (const { name, code } of snippets(root, others))
    write(`${folder}/${name}.tsx`, written + code);
}

async function documents(): Promise<readonly string[]> {
  // Reads the specification, which needs the files written above.
  const { documentBlocks } = await import("./documents.ts");
  const stale: string[] = [];
  for (const { file, content } of documentBlocks(root)) {
    if (readFileSync(file, "utf8") === content) continue;
    stale.push(relative(root, file));
    if (mode !== "--check") writeFileSync(file, content);
  }
  return stale;
}

// The indexes are not committed, so they may be missing whatever was asked for.
await writeCode();
writeConformance();
await writeSnippets();
if (mode !== "--code") {
  const stale = await documents();
  if (mode === "--check" && stale.length > 0) {
    process.stderr.write(`Out of date, run pnpm generate:\n${stale.join("\n")}\n`);
    process.exitCode = 1;
  }
}
