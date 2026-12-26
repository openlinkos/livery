import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkCode } from "@openlinkos/livery-cli/check";
import { describe, expect, test } from "vitest";
import { pageSets } from "../dist/index.js";
import { pageSets as lazySets } from "../dist/lazy.js";
import { manifests } from "../dist/manifest.js";

const source = join(import.meta.dirname, "../src/console");
const files = globSync("**/*.{ts,tsx}", { cwd: source }).sort();
const read = (file: string) => readFileSync(join(source, file), "utf8");

describe("the code", () => {
  test.each(files)("%s has nothing in it that belongs to a style", (file) => {
    expect(checkCode(read(file), file)).toEqual([]);
  });

  test.each(files)("%s uses Livery, React and its own files", (file) => {
    const from = [...read(file).matchAll(/ from "([^"]+)"/g)].map(([, name]) => name ?? "");
    expect(from.filter((name) => !/^(\.|react$|@openlinkos\/livery$)/.test(name))).toEqual([]);
  });

  test.each(files)("%s names nothing that exists", (file) => {
    const code = read(file);
    // What RFC 2606, 5737 and 3849 keep for examples, and what no address outside can be.
    const domains = code.match(/[\w-]+(\.[\w-]+)*\.(com|org|net|io|dev|cn|de)\b/g) ?? [];
    expect(domains.filter((name) => !/(^|\.)example\.(com|org|net)$/.test(name))).toEqual([]);
    const addresses = code.match(/\b\d{1,3}(\.\d{1,3}){3}\b/g) ?? [];
    const kept = /^(10|127|192\.0\.2|198\.51\.100|203\.0\.113|192\.168|0\.0\.0\.0)\b/;
    expect(addresses.filter((address) => !kept.test(address))).toEqual([]);
  });

  test.each(files)("%s does not ask for the time or for chance", (file) => {
    expect(read(file)).not.toMatch(/Date\.now|new Date\(\)|Math\.random/);
  });
});

test("the data of the manifests is that of the sets", () => {
  expect(manifests).toEqual(pageSets.map(({ manifest }) => manifest));
  expect(manifests).toEqual(lazySets.map(({ manifest }) => manifest));
});

test("every screen can be fetched by itself", async () => {
  for (const { manifest, load } of lazySets) {
    for (const { id } of manifest.screens) await expect(load(id), id).resolves.toBeDefined();
    await expect(load("nowhere")).rejects.toThrow("no screen");
  }
});

describe.each(manifests)("the manifest of $name", ({ screens, now }) => {
  test("has one id for each screen, which says the page and the state", () => {
    const ids = screens.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*(\.[a-z]+(-[a-z]+)*)?$/);
  });

  test("has every page as people see it most of the time, before its other states", () => {
    const seen = new Set<string>();
    for (const { id, page, usual, route, shows } of screens) {
      expect(id.includes("."), `${id} is the usual one`).toBe(!usual);
      if (usual) seen.add(page);
      expect(seen, id).toContain(page);
      expect(route, id).toMatch(/^\//);
      expect(shows, id).toMatch(/^[A-Z\d].*\.$/);
    }
  });

  test("stands still", () => {
    expect(now).toMatch(/^\d{4}(-\d\d){2}T\d\d:\d\d:\d\dZ$/);
  });
});
