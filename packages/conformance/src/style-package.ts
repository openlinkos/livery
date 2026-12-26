/// <reference types="node" />
// For Node. What can be said about a style package without a browser.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { StyleManifest } from "@openlinkos/livery-spec";
import { catalogue, hyphenate } from "@openlinkos/livery-spec";
import { manifestProblems } from "./manifest-problems.ts";

/** The files of a style package. `<name>` is the name in its manifest. */
export const styleFiles = {
  "package.json": "The package, with the exports below.",
  "README.md": "What it is for and how to install it.",
  "DESIGN.md": "The decisions, under the headings below.",
  "THIRD-PARTY.md": "Where fonts and icons come from, and their licences.",
  "manifest.json": "What a program needs to know and cannot read from CSS.",
  "tokens/<name>.resolver.json": "The sets of tokens, and the modifiers mode and density.",
  "css/style.css": "The entry. It imports the layers, the tokens and the rules.",
  "src/index.ts": "Exports `style` for `LiveryProvider`.",
  "test/conformance.browser.test.tsx": "Runs the conformance suite on the style.",
} as const;

export const styleExports = {
  ".": "`style`, for `LiveryProvider`.",
  "./style.css": "The style sheet.",
  "./manifest.json": "The built manifest, with the values of the tokens.",
  "./package.json": "The package itself.",
} as const;

/** The headings of `DESIGN.md`, in this order. */
export const designHeadings = {
  "What it is for": "Which products and which people, and which not. What it should feel like.",
  Principles: "Three to five sentences that decide a case nobody thought of.",
  Colour: "Grounds, ink, the accent, and what colour is never used for. How dark relates to light.",
  Type: "The families and why, the steps, figures, Chinese.",
  "Space and density": "The steps, and what changes when compact.",
  "Shape and depth": "Corners, lines, shadows: what separates things.",
  Movement: "What moves, how long, and what never does.",
  Icons: "The set, how it is drawn, and which names it draws in its own way.",
  "Charts and status": "The order of the series, and how a condition looks beside them.",
  Components: "For each component that departs from the plain reading of the tokens: what and why.",
  Never: "What a person may be tempted to do and that breaks the style.",
  Brand: "Which tokens a project may change, and within which limits.",
} as const;

/** What is missing or wrong in the folder of a style, a sentence each. */
export function stylePackageProblems(folder: string): string[] {
  const read = (path: string) => readFileSync(join(folder, path), "utf8");
  const problems: string[] = [];
  if (!existsSync(join(folder, "manifest.json"))) return ["manifest.json is missing"];
  const manifest = JSON.parse(read("manifest.json")) as Partial<StyleManifest>;
  problems.push(...manifestProblems(manifest).map((problem) => `manifest.json: ${problem}`));
  if (manifest.values) problems.push("manifest.json: the build adds the values, not a person");

  const missing = Object.keys(styleFiles)
    .map((path) => path.replace("<name>", manifest.name ?? ""))
    .filter((path) => !existsSync(join(folder, path)));
  problems.push(...missing.map((path) => `${path} is missing`));
  const { sans, mono, terminal } = manifest.fonts ?? {};
  const fonts = [sans, mono, terminal?.legible, terminal?.narrow].flatMap(
    (font) => font?.files ?? [],
  );
  for (const file of fonts) {
    if (!existsSync(join(folder, file))) problems.push(`the font ${file} is missing`);
  }

  if (!missing.includes("package.json")) {
    const { name = "", exports = {}, peerDependencies = {} } = JSON.parse(read("package.json"));
    if (!name.endsWith(`livery-style-${manifest.name}`)) {
      problems.push(`package.json: the name has to end with livery-style-${manifest.name}`);
    }
    for (const path of Object.keys(styleExports)) {
      if (!(path in exports)) problems.push(`package.json: ${path} is not exported`);
    }
    if (!("@openlinkos/livery" in peerDependencies)) {
      problems.push("package.json: @openlinkos/livery has to be a peer dependency");
    }
  }

  if (!missing.includes("DESIGN.md")) {
    const headings = [...read("DESIGN.md").matchAll(/^## (.*)$/gm)].map(([, text]) => text);
    const wanted = Object.keys(designHeadings);
    if (headings.join("\n") !== wanted.join("\n")) {
      problems.push(`DESIGN.md: the headings have to be ${wanted.join(", ")}`);
    }
  }

  if (!missing.includes("css/style.css")) {
    const imports = [...read("css/style.css").matchAll(/@import "(.*?)"/g)].map(([, path]) => path);
    if (imports[0] !== "@openlinkos/livery/layers.css") {
      problems.push("css/style.css: the first import has to be @openlinkos/livery/layers.css");
    }
    const known = new Set(Object.keys(catalogue).map((name) => `${hyphenate(name)}.css`));
    const sheets = existsSync(join(folder, "css/components"))
      ? readdirSync(join(folder, "css/components"))
      : [];
    for (const sheet of sheets) {
      if (!known.has(sheet)) problems.push(`css/components/${sheet} is about no component`);
      if (!imports.includes(`./components/${sheet}`)) {
        problems.push(`css/components/${sheet} is not imported in css/style.css`);
      }
    }
  }
  return problems;
}
