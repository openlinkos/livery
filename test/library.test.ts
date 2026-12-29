import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Files } from "../cli/src/archive.ts";
import { tooOldFor, yearOf } from "../cli/src/library.ts";
import { filesOf } from "../cli/src/store.ts";
import { styles } from "./styles.ts";

let project: string;
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(project, path)), { recursive: true });
  writeFileSync(join(project, path), text);
};
beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "livery-library-"));
});
afterEach(() => rmSync(project, { recursive: true }));

/** A style that sorts with a method of 2023. */
const sorts: Files = new Map([["components/list.tsx", Buffer.from("rows.toSorted(by);\n")]]);
const plain: Files = new Map([
  ["components/list.tsx", Buffer.from("// .toSorted(\nrows.sort();\n")],
]);
const found = (files = sorts) => tooOldFor(project, "src/docket", files);

describe("the library that the type check of a project knows", () => {
  it("is enough for a style when it is of the year that the command reads from its source", () => {
    for (const { id, folder: at } of styles) {
      const folder = fileURLToPath(at);
      const year = `ES${yearOf(filesOf(folder))}`;
      write(
        `${id}.json`,
        JSON.stringify({
          extends: resolve("tsconfig.base.json"),
          compilerOptions: {
            noEmit: true,
            allowImportingTsExtensions: true,
            target: year,
            lib: [year, "DOM", "DOM.Iterable"],
          },
          include: [folder],
          exclude: [join(folder, "example"), join(folder, "node_modules")],
        }),
      );
      const { status, stdout } = spawnSync(
        "node",
        [resolve("node_modules/typescript/bin/tsc"), "-p", join(project, `${id}.json`)],
        { encoding: "utf8" },
      );
      expect(stdout, `${id} with ${year}`).toBe("");
      expect(status).toBe(0);
    }
  });

  it("is read from the settings that hold for the source, and not from those of another part", () => {
    write(
      "tsconfig.json",
      JSON.stringify({
        files: [],
        references: [{ path: "./tsconfig.node.json" }, { path: "./tsconfig.app.json" }],
      }),
    );
    write(
      "tsconfig.node.json",
      JSON.stringify({ compilerOptions: { lib: ["ES2023"] }, include: ["vite.config.ts"] }),
    );
    const app = `{
  "compilerOptions": {
    /* Settings of a template */
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"], // of 2020
  },
  "include": ["src/**/*.ts", "src/**/*.tsx"],
}
`;
    write("tsconfig.app.json", app);
    expect(found()).toEqual({
      file: "tsconfig.app.json",
      has: "ES2020",
      needs: "ES2023",
      line: '"lib": ["ES2023", "DOM", "DOM.Iterable"]',
      isThere: true,
    });
    expect(readFileSync(join(project, "tsconfig.app.json"), "utf8")).toBe(app);
    expect(found(plain)).toBeUndefined();
  });

  it("comes from the target when there is no lib, and from a file that is extended", () => {
    write("base.json", JSON.stringify({ compilerOptions: { target: "es2017" } }));
    write("tsconfig.json", JSON.stringify({ extends: "./base", include: ["**/*.ts"] }));
    expect(found()).toEqual({
      file: "tsconfig.json",
      has: "ES2017",
      needs: "ES2023",
      line: '"lib": ["ES2023", "DOM", "DOM.Iterable"]',
      isThere: false,
    });
  });

  it("is not spoken of when it is new enough or cannot be known", () => {
    expect(found()).toBeUndefined();
    for (const settings of [
      { compilerOptions: { target: "ES2017", lib: ["dom", "esnext"] } },
      { compilerOptions: { target: "ES2023" } },
      { compilerOptions: { lib: ["ES2022", "ES2023.Array", "DOM"] } },
      { compilerOptions: {} },
      { extends: "@tsconfig/not-installed", compilerOptions: { target: "ES2020" } },
    ]) {
      write("tsconfig.json", JSON.stringify(settings));
      expect(found(), JSON.stringify(settings)).toBeUndefined();
    }
    write("tsconfig.json", "{ broken");
    expect(found()).toBeUndefined();
  });
});
