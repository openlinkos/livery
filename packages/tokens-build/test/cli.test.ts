import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const bin = join(import.meta.dirname, "../bin/livery-tokens.js");
let folder: string;
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "livery-tokens-"));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

function run(...args: string[]) {
  return spawnSync(process.execPath, [bin, ...args], { encoding: "utf8" });
}

function document(tokens: object): string {
  const file = join(folder, "a.resolver.json");
  writeFileSync(
    file,
    JSON.stringify({
      version: "2025.10",
      sets: { base: { sources: [tokens] } },
      resolutionOrder: [{ $ref: "#/sets/base" }],
    }),
  );
  return file;
}

test("writes the file", () => {
  const out = join(folder, "new/tokens.css");
  const file = document({ gap: { $type: "dimension", $value: { value: 1, unit: "rem" } } });
  expect(run(file, "--layer", "livery.style", "--out", out).status).toBe(0);
  expect(readFileSync(out, "utf8")).toContain("--lv-gap: 1rem;");
});

test("adds the values to a manifest", () => {
  const manifest = join(folder, "manifest.json");
  writeFileSync(manifest, JSON.stringify({ name: "paper" }));
  const out = join(folder, "dist/tokens.css");
  const file = document({ gap: { $type: "dimension", $value: { value: 1, unit: "rem" } } });
  const { status } = run(file, "--layer", "livery.style", "--out", out, "--manifest", manifest);
  expect(status).toBe(0);
  expect(JSON.parse(readFileSync(join(folder, "dist/manifest.json"), "utf8"))).toEqual({
    name: "paper",
    values: { base: { "--lv-gap": "1rem" } },
  });
});

test("fails with the token's name", () => {
  const file = document({ gap: { $value: 1 } });
  const result = run(file, "--layer", "livery.style", "--out", join(folder, "tokens.css"));
  expect(result.status).toBe(1);
  expect(result.stderr).toContain("livery-tokens: gap: no $type");
});

test("explains itself when called wrongly", () => {
  expect(run()).toMatchObject({ status: 2, stderr: expect.stringContaining("Usage:") });
  expect(run("--what")).toMatchObject({ status: 2, stderr: expect.stringContaining("Usage:") });
});
