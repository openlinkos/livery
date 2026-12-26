import { execFileSync } from "node:child_process";
import { existsSync, globSync, readFileSync } from "node:fs";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { screens } from "../example/src/routes.ts";
import { styles } from "../preview/src/styles.ts";

const read = (path: string) => readFileSync(path, "utf8");
const json = (path: string) => JSON.parse(read(path));
const folders = globSync("styles/*/style.json").map((path) => path.split("/")[1] ?? "");
const vocabulary = read("spec/vocabulary.md");
/** The names in the first column of the tables under a heading. */
const named = (heading: string) => {
  const part = vocabulary.split(/^## /m).find((one) => one.startsWith(heading)) ?? "";
  return [...part.matchAll(/^\| `([a-z0-9-]+)`/gm)].map((match) => match[1] ?? "");
};

describe("the styles", () => {
  it("are all in the preview", () => {
    expect(styles.map((one) => one.id).sort()).toEqual(folders.sort());
  });

  it.each(folders)("%s has a style.json that the schema accepts", (id) => {
    const accepts = new Ajv2020({ allErrors: true, strict: false }).compile(
      json("spec/style.schema.json"),
    );
    accepts(json(`styles/${id}/style.json`));
    expect(accepts.errors ?? []).toEqual([]);
  });

  it.each(folders)("%s holds what the specification asks for", (id) => {
    const counts = JSON.parse(
      execFileSync("node", ["cli/bin/livery.js", "check", `styles/${id}`, "--json"], {
        encoding: "utf8",
      }),
    ) as { what: string; found: unknown[] }[];
    expect(counts.filter((one) => one.found.length > 0)).toEqual([]);
  });

  it.each(folders)("%s uses the names of the vocabulary, and says which it does without", (id) => {
    const style = json(`styles/${id}/style.json`);
    const components = named("Components");
    const recipes = named("Recipes");
    const without = Object.keys(style.without ?? {});
    expect(Object.keys(style.components).filter((name) => !components.includes(name))).toEqual([]);
    expect(components.filter((name) => !style.components[name] && !without.includes(name))).toEqual(
      [],
    );
    expect(Object.keys(style.recipes).sort()).toEqual([...recipes].sort());
    expect(Object.keys(style.values).filter((name) => !named("Values").includes(name))).toEqual([]);
    expect(
      named("Values").filter((name) => !style.values[name] && !without.includes(name)),
    ).toEqual([]);
  });

  it.each(folders)("%s has every version exact and the same as this repository", (id) => {
    const catalog = Object.fromEntries(
      [...read("pnpm-workspace.yaml").matchAll(/^ {2}"?([@\w/-]+)"?: ([\d.]+)$/gm)].map((match) => [
        match[1],
        match[2],
      ]),
    );
    const { dependencies } = json(`styles/${id}/package.json`);
    const own = Object.entries(dependencies as Record<string, string>).filter(
      ([, version]) => !version.startsWith("workspace:"),
    );
    expect(own.filter(([name, version]) => catalog[name] !== version)).toEqual([]);
  });

  it.each(folders)("%s has the licence of every font in its folder", (id) => {
    const { fonts } = json(`styles/${id}/style.json`) as {
      fonts: { family: string; files: string[] }[];
    };
    const licences = read(`styles/${id}/LICENSES.md`);
    for (const { family, files } of fonts) {
      expect(licences).toContain(family);
      for (const file of files) expect(existsSync(`styles/${id}/${file}`)).toBe(true);
    }
    expect(fonts.flatMap((one) => one.files).sort()).toEqual(
      globSync(`styles/${id}/fonts/*`)
        .map((path) => path.split("/").slice(2).join("/"))
        .sort(),
    );
  });
});

describe("the example application", () => {
  it("has a screen for every recipe", () => {
    const shown = new Set<string>(screens.map((one) => one.recipe));
    // The frame is around all of them.
    expect(named("Recipes").filter((name) => name !== "frame" && !shown.has(name))).toEqual([]);
  });

  it("holds no style", () => {
    const styled = globSync("example/src/**/*").filter((path) => /\.(css|tsx)$/.test(path));
    expect(styled).toEqual([]);
  });
});

describe("the documents", () => {
  const documents = globSync("{*.md,spec/**/*.md,styles/*/*.md,cli/*.md,.github/**/*.md}");

  it("link to files that exist", () => {
    const lost = documents.flatMap((path) =>
      [...read(path).matchAll(/\]\((?!https?:|mailto:|#)([^)#]+)(?:#[^)]*)?\)/g)]
        .map((match) => new URL(match[1] ?? "", `file:///${path}`).pathname.slice(1))
        .filter((to) => !existsSync(to))
        .map((to) => `${path}: ${to}`),
    );
    expect(lost).toEqual([]);
  });

  it("name no person, no machine and no folder of a person", () => {
    const tracked = execFileSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard"],
      { encoding: "utf8" },
    )
      .split("\n")
      .filter((path) => path && existsSync(path) && !/\.(woff2|png|ico)$|pnpm-lock/.test(path));
    const found = tracked.flatMap((path) =>
      [
        ...read(path).matchAll(
          /\/Users\/\w+|\/home\/(?!node\b)\w+|[\w.+-]+@(?!example\b|fulmar\.example)[\w-]+\.(?:com|cn|io|org|net)\b/g,
        ),
      ].map((match) => `${path}: ${match[0]}`),
    );
    expect(found).toEqual([]);
  });
});
