import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Page } from "../src/model.ts";
import { siteOf } from "../src/site.ts";
import { files, root } from "../src/sources/repository.ts";
import { ids } from "../src/sources/styles.ts";
import { en } from "../src/text/en.ts";

const { pages } = siteOf();
const all = [...pages.values()];

/** The places in a page that hold nothing. An empty list is one too, but for those that may be empty. */
const mayBeEmpty = new Set(["without", "usedBy", "rules", "properties", "questions", "places"]);
function empty(value: unknown, at: string): string[] {
  if (value === undefined || value === null) return [at];
  if (typeof value === "string") return value.trim() === "" ? [at] : [];
  if (Array.isArray(value)) {
    if (value.length === 0) return mayBeEmpty.has(at.split(".").at(-1) ?? "") ? [] : [at];
    return value.flatMap((one, index) => empty(one, `${at}.${index}`));
  }
  if (typeof value === "object")
    return Object.entries(value).flatMap(([name, one]) => empty(one, `${at}.${name}`));
  return [];
}

describe("the content of the site", () => {
  it("has the same pages in both languages", () => {
    const paths = (language: string) =>
      all.filter((one) => one.language === language).map((one) => `${one.path} ${one.type}`);
    expect(paths("zh")).toEqual(paths("en"));
  });

  it("fills every slot", () => {
    // A cell of a table in a document can be empty, because the document has it so.
    const places = all.flatMap((page) =>
      empty(page, `${page.language}${page.path}`).filter(
        (one) => !/\.checks\.\d+\.(result|by)$|\.rows\.\d+\.\d+$/.test(one),
      ),
    );
    expect(places).toEqual([]);
  });

  it("has a page for every style, with every component and every recipe", () => {
    for (const id of ids) {
      const { components, recipes } = JSON.parse(
        readFileSync(join(root, `styles/${id}/style.json`), "utf8"),
      ) as { components: object; recipes: object };
      for (const [what, names] of Object.entries({ components, recipes }))
        for (const name of Object.keys(names))
          expect(pages.has(`/styles/${id}/${what}/${name}`), `${id} ${name}`).toBe(true);
    }
  });

  it("describes each page in a sentence that a search result has room for", () => {
    const long = all.filter((one) => one.description.length > 160).map((one) => one.path);
    expect(long).toEqual([]);
    for (const language of ["en", "zh"]) {
      const seen = new Map<string, Page>();
      const same = all
        .filter((one) => one.language === language && one.type !== "lost")
        .filter((one) => {
          const before = seen.has(one.description);
          seen.set(one.description, one);
          return before;
        });
      expect(same.map((one) => one.path)).toEqual([]);
    }
  });

  it("says what Livery is in the same sentence everywhere", () => {
    const sentence = en.definition.split(": ")[0] ?? "";
    expect(sentence).toBe("Livery is Agent UI Infra");
    for (const file of ["README.md", "spec/README.md"])
      expect(readFileSync(join(root, file), "utf8"), file).toContain(sentence);
  });
});

describe("the source of the site", () => {
  const sources = files("site/{src,scripts}/**/*.{ts,tsx,css}");

  it("names no style, but for the one that the site is built in", () => {
    const names = new RegExp(`["'\`/](${ids.join("|")})["'\`/]`);
    const wrong = sources.flatMap((file) =>
      readFileSync(join(root, file), "utf8")
        .split("\n")
        .filter((line) => names.test(line) && !/^const look = /.test(line))
        .map((line) => `${file}: ${line.trim()}`),
    );
    expect(wrong).toEqual([]);
  });

  it("has no look of its own", () => {
    const styles = sources.filter((one) => one.endsWith(".css"));
    expect(styles).toEqual(["site/src/style.css"]);
    const text = readFileSync(join(root, "site/src/style.css"), "utf8");
    expect(text.replace(/\/\*[\s\S]*?\*\/|@import [^;]+;|@layer [^;{]+;/g, "").trim()).toBe("");
  });

  it("has a Chinese text for each document of the specification", () => {
    const names = (folder: string) =>
      readdirSync(join(root, folder)).filter((one) => one.endsWith(".md"));
    expect(names("site/content/zh/spec").sort()).toEqual(names("spec").sort());
  });
});
