import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { manifests } from "../dist/manifest.js";

const root = join(import.meta.dirname, "../..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const ids = new Set(manifests.flatMap(({ screens }) => screens.map(({ id }) => id)));

/** The names in a line “Screens: `machines`, `machines.no-match`”. */
const namedIn = (text: string) =>
  [...text.matchAll(/^Screens: (.+)$/gm)].flatMap(([, line = ""]) =>
    [...line.matchAll(/`([^`]+)`/g)].map(([, id = ""]) => id),
  );

const documents = [
  "README.md",
  "AGENTS.md",
  "pages/README.md",
  ...globSync("docs/**/*.md", { cwd: root }),
];

test.each(documents)("the screens that %s names are in a manifest", (file) => {
  expect(namedIn(read(file)).filter((id) => !ids.has(id))).toEqual([]);
});

describe("docs/spec/patterns.md", () => {
  const [head = "", ...patterns] = read("docs/spec/patterns.md").split(/^## /m);
  const titles = patterns.map((text) => text.slice(0, text.indexOf("\n")));

  test.each(patterns.slice(0, -1).map((text, index) => [titles[index], text] as const))(
    "%s says when, with what, what not to do, and which screens show it",
    (_, text) => {
      for (const word of ["**When:**", "**With:**", "**Not:**"]) expect(text).toContain(word);
      expect(namedIn(text).length).toBeGreaterThan(0);
    },
  );

  test("its table leads to every pattern", () => {
    const linked = [...head.matchAll(/\| \[(.+?)\]\(#/g)].map(([, title]) => title);
    expect(linked).toEqual(titles.slice(0, -1));
  });
});
