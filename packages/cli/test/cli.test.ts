import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, expect, test } from "vitest";
import manifest from "../package.json" with { type: "json" };

const bin = join(import.meta.dirname, "../bin/livery.js");
const folder = mkdtempSync(join(tmpdir(), "livery-cli-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

function livery(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [bin, ...args], {
    encoding: "utf8",
    cwd: folder,
  });
  return { status, stdout, stderr };
}

const names = ["init", "find", "check", "shot", "switch", "upgrade"];

test("lists the commands", () => {
  const { status, stdout } = livery("--help");
  expect(status).toBe(0);
  const listed = [...stdout.matchAll(/^ {2}(\w+) /gm)].map(([, name]) => name);
  expect(listed).toEqual(names);
  expect(stdout).not.toContain("not implemented");
});

test.each(names)("%s says how it is called", (name) => {
  const { status, stdout } = livery(name, "--help");
  expect(status).toBe(0);
  expect(stdout).toMatch(new RegExp(`^Usage: livery ${name} `));
  expect(stdout).toMatch(/^ {2}--json /m);
  // It is read in a terminal.
  expect(stdout.split("\n").filter((line) => line.length > 110)).toEqual([]);
});

test("prints its version", () => {
  expect(livery("--version")).toMatchObject({ status: 0, stdout: `${manifest.version}\n` });
});

test("fails on an unknown command and on none", () => {
  expect(livery("paint")).toMatchObject({ status: 2, stdout: "" });
  expect(livery("paint").stderr).toContain('unknown command "paint"');
  expect(livery().status).toBe(2);
});

test("fails on an unknown option, for a person and for a program", () => {
  const said = livery("check", "--colour");
  expect(said).toMatchObject({ status: 2, stdout: "" });
  expect(said.stderr).toBe("livery check: unknown option '--colour'. --help lists the options\n");
  const { status, stdout, stderr } = livery("check", "--colour", "--json");
  expect({ status, stderr }).toEqual({ status: 2, stderr: "" });
  expect(JSON.parse(stdout)).toEqual({
    error: "unknown option '--colour'. --help lists the options",
  });
});

test.each([["init"], ["switch", "nacre"], ["upgrade"], ["shot"]])(
  "%s needs a project",
  (...args) => {
    const { status, stderr } = livery(...args);
    expect({ status, stderr }).toEqual({
      status: 2,
      stderr: `livery ${args[0]}: there is no package.json here or above\n`,
    });
  },
);

test("says what is wrong in livery.json", () => {
  writeFileSync(join(folder, "package.json"), "{}");
  const said = (settings: string) => {
    writeFileSync(join(folder, "livery.json"), settings);
    return livery("check", ".");
  };
  expect(said("{ pages }").stderr).toMatch(/^livery check: livery\.json: /);
  expect(said('{ "colour": "red" }').stderr).toBe(
    'livery check: livery.json has "colour", which is unknown\n',
  );
  expect(said('{ "pages": ["machines"] }')).toMatchObject({ status: 2 });
  expect(said('{ "pages": ["/machines"], "check": ["src"] }').status).toBe(0);
});
