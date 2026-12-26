import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { writtenFor } from "../dist/components/terminal/dress.js";

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

// `Terminal` sets two private fields of xterm.js, see dress.ts. Another version can have others, so
// it must not arrive unnoticed, neither here nor in a project.
test("xterm.js is the version that the terminal is written for, and no range", () => {
  const { version } = JSON.parse(read("../node_modules/@xterm/xterm/package.json"));
  expect(version, "read the comment at `writtenFor` in dress.ts first").toBe(writtenFor);
  expect(read("../../../pnpm-workspace.yaml")).toContain(`"@xterm/xterm": ${writtenFor}\n`);
  const { dependencies } = JSON.parse(read("../package.json"));
  expect(dependencies["@xterm/xterm"], "taken from the catalogue of the workspace").toBe(
    "catalog:",
  );
});
