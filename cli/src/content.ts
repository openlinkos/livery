import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** What the command brings along. The build puts all of it into the one file; from a clone it is read here. */

export interface Entry {
  name: string;
  kind: "recipe" | "component" | "state" | "value";
  what: string;
  /** The same in Chinese. */
  zh: string;
  /** Other words for it, in both languages. */
  aliases: string[];
}

export interface Screen {
  id: string;
  recipe: string;
  title: string;
  address: string;
}

export interface Question {
  /** The pictures that it is asked about: the whole page, one of the parts below it, or the phone. */
  at: "page" | "head" | "body" | "phone";
  ask: string;
  /** It can only be answered when the page of the style stands beside. */
  both?: boolean;
}

export interface Content {
  version: string;
  /** Where the styles and newer versions come from. */
  origin: string;
  entries: Entry[];
  /** The pages of the example application, which every style shows. */
  screens: Screen[];
  /** The skills, by their names. */
  skills: Record<string, string>;
  /** What `livery guide` prints about work that is the same in every style. */
  guides: Record<string, string>;
  /** What is asked about a page beside the page of the style, by the kind of the page. */
  questions: Record<string, Question[]>;
}

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");
const names = (folder: string) => readdirSync(fileURLToPath(new URL(folder, root)));

function vocabulary(): Entry[] {
  const kinds: Entry["kind"][] = ["recipe", "component", "state", "value"];
  const rows = (text: string) => {
    let at = -1;
    return text.split("\n").flatMap((line) => {
      if (line.startsWith("## ")) at++;
      const [, name, what] = /^\| `([\w-]+)` \| (.+?) (?:\||$)/.exec(line) ?? [];
      const kind = kinds[at];
      return name && what && kind ? [{ name, what, kind }] : [];
    });
  };
  const chinese = rows(read("site/content/zh/spec/vocabulary.md"));
  const aliases = JSON.parse(read("cli/content/aliases.json")) as Record<string, string[]>;
  return rows(read("spec/vocabulary.md")).map((one) => ({
    ...one,
    zh: chinese.find((it) => it.name === one.name && it.kind === one.kind)?.what ?? "",
    // A state and a value can have the same name. The other words belong to the value.
    aliases: one.kind === "state" ? [] : (aliases[one.name] ?? []),
  }));
}

export async function contentOfRepository(): Promise<Content> {
  const routes = new URL("example/src/routes.ts", root).href;
  const { screens } = (await import(routes)) as { screens: Screen[] };
  return {
    version: (JSON.parse(read("cli/package.json")) as { version: string }).version,
    origin: "https://livery.openlinkos.com",
    entries: vocabulary(),
    screens,
    skills: Object.fromEntries(
      names("skills/")
        .filter((name) => name.startsWith("livery-"))
        .map((name) => [name, read(`skills/${name}/SKILL.md`)]),
    ),
    guides: Object.fromEntries(
      names("cli/content/guides/").map((name) => [
        name.replace(/\.md$/, ""),
        read(`cli/content/guides/${name}`),
      ]),
    ),
    questions: JSON.parse(read("cli/content/questions.json")) as Record<string, Question[]>,
  };
}

/** Whether this is the one file that was built. Without it the command runs from a clone. */
export const isBuilt = false;
export const content: Content = await contentOfRepository();
