import { createHash } from "node:crypto";
import { existsSync, globSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Language, Text } from "../model.ts";

/** The repository, from which every page is made. Paths are relative to its root. */
export const root = fileURLToPath(new URL("../../..", import.meta.url));
export const repository = "https://github.com/openlinkos/livery";
export const origin = "https://livery.openlinkos.com";

export const read = (path: string) => readFileSync(join(root, path), "utf8");
export const readJson = <Value>(path: string): Value => JSON.parse(read(path)) as Value;
export const exists = (path: string) => existsSync(join(root, path));
export const isFolder = (path: string) => exists(path) && statSync(join(root, path)).isDirectory();
export const files = (pattern: string) => globSync(pattern, { cwd: root }).sort();
/** Where a file or a folder is seen on GitHub. */
export const onGitHub = (path: string) =>
  `${repository}/${isFolder(path) ? "tree" : "blob"}/main/${path.replace(/\/$/, "")}`;

/** A short name for what a file says, by which a Chinese text knows the English one that it was written to. */
export const nameOf = (text: string) =>
  createHash("sha256").update(text.trim()).digest("hex").slice(0, 10);

const chinese = (path: string) => `site/content/zh/${path}`;
const mark = /^<!-- English: ([0-9a-f]+) -->\n+/;

/**
 * A document in the language of the page. The Chinese one stands in site/content/zh, under the same path,
 * and its first line names the English text that it was written to. Without one the English text is shown.
 */
export function textOf(path: string, language: Language): Text {
  const english = read(path);
  if (language === "en") return { markdown: english, language: "en", file: path, of: path };
  if (!exists(chinese(path)))
    return { markdown: english, language: "en", file: path, of: path, behind: "missing" };
  const written = read(chinese(path));
  const of = mark.exec(written)?.[1];
  return {
    markdown: written.replace(mark, ""),
    language: "zh",
    file: chinese(path),
    of: path,
    ...(of === nameOf(english) ? {} : { behind: "older" as const }),
  };
}

/** What a Chinese page says in place of an English text in a JSON file: the same keys with other sentences. */
export function chineseJson<Value>(path: string): Partial<Value> {
  return exists(chinese(path)) ? readJson<Partial<Value>>(chinese(path)) : {};
}
