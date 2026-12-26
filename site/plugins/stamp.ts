import { execFileSync } from "node:child_process";
import type { Plugin } from "vite";
import type { Build, Change } from "../src/build.ts";

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" }).trim();

/** What `git log` knows about a range of commits, the newest first. */
function changes(range: string): readonly Change[] {
  const lines = git("log", "--first-parent", "--format=%h%x09%cI%x09%s", range).split("\n");
  return lines
    .filter((line) => line !== "")
    .map((line) => {
      const [sha = "", at = "", subject = ""] = line.split("\t");
      return { sha: sha.slice(0, 7), at, subject };
    });
}

/**
 * Which version of the repository this is. `LIVERY_PREVIOUS` is the commit that was deployed before,
 * which the workflow reads from the last image.
 */
export function build(): Build {
  const [sha = "", at = ""] = git("log", "-1", "--format=%H%x09%cI").split("\t");
  const previous = process.env.LIVERY_PREVIOUS;
  const isDirty = git("status", "--porcelain") !== "";
  return {
    sha: sha.slice(0, 7),
    at: new Date(at).toISOString(),
    isDirty,
    ...(previous && {
      previous: previous.slice(0, 7),
      changes: changes(`${previous}..${sha}`),
    }),
  };
}

const id = "virtual:build";

/**
 * The stamp of the build, for the pages, and as `/build.json` for a page that asks for a newer one. In
 * the built site it stands in the HTML, see `build/stills.ts`, and not in a script, which would be a
 * new file with every commit.
 */
export function stamp(): Plugin {
  const stamped = build();
  let isServed = false;
  return {
    name: "stamp",
    configResolved({ command }) {
      isServed = command === "serve";
    },
    resolveId: { filter: { id: /^virtual:build$/ }, handler: () => `\0${id}` },
    load: {
      filter: { id: /^\0virtual:build$/ },
      handler() {
        const value =
          isServed || this.environment.name === "ssr"
            ? JSON.stringify(stamped)
            : 'JSON.parse(document.getElementById("build").textContent)';
        return `export const build = ${value};`;
      },
    },
    generateBundle() {
      const { sha, at } = stamped;
      this.emitFile({
        type: "asset",
        fileName: "build.json",
        source: `${JSON.stringify({ sha, at })}\n`,
      });
    },
  };
}
