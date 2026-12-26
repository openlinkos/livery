// Writes the specification for readers that do not run TypeScript: the data as JSON, what the documents
// say about when to use what as `guide.json`, and the documents, so that a project has them at the
// version it has installed. And writes it once more without what only people read, for the
// implementation, so that no product sends it to its users.
import { cpSync, globSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as spec from "../dist/index.js";
import { patternsIn, usageOf } from "./guide.ts";

const file = (name: string) => new URL(`../dist/${name}`, import.meta.url);
const write = (name: string, content: unknown) =>
  writeFileSync(file(name), `${JSON.stringify(content, null, 2)}\n`);

write("spec.json", {
  version: spec.specVersion,
  components: spec.components,
  catalogue: spec.catalogue,
  vocabulary: spec.vocabulary,
  states: spec.stateWords,
  families: spec.families,
  icons: spec.icons,
  tokens: spec.tokenRoles,
  constants: spec.constants,
});
write("manifest.schema.json", spec.manifestSchema);
const document = (path: string) => new URL(`../../../docs/${path}.md`, import.meta.url);
write("guide.json", {
  components: Object.fromEntries(
    Object.keys(spec.components).map((name) => [
      name,
      {
        names: spec.otherNamesFor(name as spec.ComponentName),
        ...usageOf(document(`components/${spec.hyphenate(name)}`)),
      },
    ]),
  ),
  icons: Object.fromEntries(spec.iconNames.map((name) => [name, spec.otherWordsFor(name)])),
  patterns: patternsIn(document("spec/patterns")),
});

rmSync(file("docs"), { recursive: true, force: true });
for (const folder of ["components", "spec"]) {
  cpSync(new URL(`../../../docs/${folder}`, import.meta.url), file(`docs/${folder}`), {
    recursive: true,
  });
}

const prose = new Set("description,summary,when,typescript,element,note,sign,use".split(","));
/** A prop may be called `description`. It is an object, and stays. */
function withoutProse(key: string, value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const entries = Object.entries(value);
  // The words that can be chosen, each with what it means.
  if (key === "values") return Object.fromEntries(entries.map(([word]) => [word, ""]));
  return Object.fromEntries(
    entries.filter(([name, one]) => typeof one !== "string" || !prose.has(name)),
  );
}

/** The modules with nothing but data in them, beside the definitions of the components. */
const data = new Set(["constants.js", "icons.js", "motion.js"]);

rmSync(file("runtime"), { recursive: true, force: true });
const dist = fileURLToPath(file(""));
for (const name of globSync("**/*.js", { cwd: dist, exclude: ["runtime/**", "layout.js"] })) {
  const target = `${dist}runtime/${name}`;
  mkdirSync(dirname(target), { recursive: true });
  if (!name.endsWith("/definition.js") && !data.has(name)) {
    cpSync(dist + name, target);
    // What it tells a developer needs the prose. A product leaves this file out.
    if (name === "icon-words.js") {
      writeFileSync(target, readFileSync(target, "utf8").replace("./icons.js", "../icons.js"));
    }
    continue;
  }
  const module = await import(pathToFileURL(dist + name).href);
  const lines = Object.entries(module).map(
    ([key, value]) => `export const ${key} = ${JSON.stringify(value, withoutProse)};\n`,
  );
  writeFileSync(target, lines.join(""));
}
