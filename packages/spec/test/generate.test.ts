import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, test } from "vitest";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const code = "packages/spec/src/components.generated.ts";
const suites = "packages/conformance/src/suites.generated.ts";

let folder: string;
const read = (file: string) => readFileSync(join(folder, file), "utf8");

/** A repository in which nothing exists but the generator and the folders of three components. */
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), "generate-"));
  cpSync(join(root, "scripts"), join(folder, "scripts"), { recursive: true });
  symlinkSync(join(root, "node_modules"), join(folder, "node_modules"));
  for (const name of ["text-input", "switch", "import"]) {
    mkdirSync(join(folder, "packages/spec/src/components", name), { recursive: true });
  }
  execFileSync(process.execPath, [join(folder, "scripts/generate.ts"), "--code"]);
});
afterAll(() => rmSync(folder, { recursive: true, force: true }));

test("a definition is called like its component, in camel case", () => {
  expect(read(code)).toContain("import { textInput, type TextInputProps }");
  expect(read(code)).toContain("TextInput: textInput,");
  expect(read(suites)).toContain("textInput: textInputSuite,");
});

test("a component whose name is a word of the language has Control added to its definition", () => {
  expect(read(code)).toContain("import { switchControl, type SwitchProps }");
  expect(read(code)).toContain("Switch: switchControl,");
  expect(read(code)).toContain("import { importControl, type ImportProps }");
  expect(read(suites)).toContain("switchControl: switchControlSuite,");
});

test("everything that is written can be parsed", () => {
  const files = readdirSync(folder, { recursive: true, encoding: "utf8" }).filter(
    (file) => /\.generated(\.ts|\/.*\.ts)$/.test(file) && !file.startsWith("node_modules"),
  );
  expect(files.length).toBeGreaterThan(4);
  for (const file of files) expect(() => stripTypeScriptTypes(read(file)), file).not.toThrow();
});
