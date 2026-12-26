import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  designHeadings,
  styleExports,
  styleFiles,
  stylePackageProblems,
} from "@openlinkos/livery-conformance/style-package";
import { iconNames, specVersion } from "@openlinkos/livery-spec";
import { afterEach, beforeEach, expect, test } from "vitest";

const font = (family: string, files: string[]) => ({
  family,
  files,
  licence: "OFL-1.1",
  cjk: ["PingFang SC"],
});

const manifest = {
  name: "sample",
  title: "Sample",
  description: "Exists to prove that the check of a style package can fail.",
  spec: specVersion,
  fonts: {
    sans: font("Sample Sans", ["fonts/sans.woff2"]),
    mono: font("Menlo", []),
    terminal: {
      legible: font("Sample Legible", ["fonts/legible.woff2"]),
      narrow: font("Sample Narrow", []),
    },
  },
  icons: {
    source: "Straight lines",
    licence: "None needed",
    grid: 200,
    draw: "stroke",
    glyphs: Object.fromEntries(iconNames.map((name, index) => [name, [`M0 0L${index} 200`]])),
  },
};

const packageJson = {
  name: "@openlinkos/livery-style-sample",
  exports: Object.fromEntries(Object.keys(styleExports).map((path) => [path, "./file"])),
  peerDependencies: { "@openlinkos/livery": "^1.0.0" },
};

const files: Record<string, string> = {
  ...Object.fromEntries(
    Object.keys(styleFiles).map((path) => [path.replace("<name>", "sample"), ""]),
  ),
  "manifest.json": JSON.stringify(manifest),
  "package.json": JSON.stringify(packageJson),
  "DESIGN.md": Object.keys(designHeadings)
    .map((heading) => `## ${heading}\n`)
    .join("\n"),
  "css/style.css":
    '@import "@openlinkos/livery/layers.css";\n@import "../dist/tokens.css";\n@import "./components/button.css";\n',
  "css/components/button.css": "",
  "fonts/sans.woff2": "",
  "fonts/legible.woff2": "",
};

let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "livery-style-"));
});
afterEach(() => rmSync(folder, { recursive: true }));

function problemsWith(changes: Record<string, string | undefined>): string[] {
  for (const [path, content] of Object.entries({ ...files, ...changes })) {
    if (content === undefined) continue;
    mkdirSync(dirname(join(folder, path)), { recursive: true });
    writeFileSync(join(folder, path), content);
  }
  return stylePackageProblems(folder);
}

test("a complete package has no problem", () => {
  expect(problemsWith({})).toEqual([]);
});

const headings = Object.keys(designHeadings);
test.each<[string, Record<string, string | undefined>, string]>([
  ["no manifest", { "manifest.json": undefined }, "manifest.json is missing"],
  ["no design decisions", { "DESIGN.md": undefined }, "DESIGN.md is missing"],
  [
    "no tokens",
    { "tokens/sample.resolver.json": undefined },
    "tokens/sample.resolver.json is missing",
  ],
  ["no font file", { "fonts/sans.woff2": undefined }, "the font fonts/sans.woff2 is missing"],
  [
    "no file of a font for terminals",
    { "fonts/legible.woff2": undefined },
    "the font fonts/legible.woff2 is missing",
  ],
  [
    "a manifest with a wrong word",
    { "manifest.json": JSON.stringify({ ...manifest, version: 2 }) },
    "manifest.json: manifest must NOT have additional properties: version",
  ],
  [
    "values written by hand",
    {
      "manifest.json": JSON.stringify({ ...manifest, values: { base: {}, dark: {}, compact: {} } }),
    },
    "manifest.json: the build adds the values, not a person",
  ],
  [
    "another package name",
    { "package.json": JSON.stringify({ ...packageJson, name: "sample" }) },
    "package.json: the name has to end with livery-style-sample",
  ],
  [
    "a missing export",
    { "package.json": JSON.stringify({ ...packageJson, exports: { ".": "" } }) },
    "package.json: ./style.css is not exported",
  ],
  [
    "its own copy of Livery",
    { "package.json": JSON.stringify({ ...packageJson, peerDependencies: {} }) },
    "package.json: @openlinkos/livery has to be a peer dependency",
  ],
  [
    "a heading left out",
    { "DESIGN.md": `## ${headings[0]}\n` },
    `DESIGN.md: the headings have to be ${headings.join(", ")}`,
  ],
  [
    "no order of the layers",
    { "css/style.css": '@import "./components/button.css";' },
    "css/style.css: the first import has to be @openlinkos/livery/layers.css",
  ],
  [
    "a sheet that is not loaded",
    { "css/components/link.css": "" },
    "css/components/link.css is not imported in css/style.css",
  ],
  [
    "a sheet about nothing",
    { "css/components/hero.css": "" },
    "css/components/hero.css is about no component",
  ],
])("notices: %s", (_, changes, problem) => {
  expect(problemsWith(changes)).toContain(problem);
});

test("the official styles are complete", () => {
  const styles = fileURLToPath(new URL("../../../styles", import.meta.url));
  for (const { name } of readdirSync(styles, { withFileTypes: true }).filter((e) =>
    e.isDirectory(),
  )) {
    if (!existsSync(join(styles, name, "package.json"))) continue;
    expect(stylePackageProblems(join(styles, name)), name).toEqual([]);
  }
});
