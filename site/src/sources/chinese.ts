import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { exists, files, nameOf, read, readJson, root } from "./repository.ts";
import { ids, sentencesOf } from "./styles.ts";

/**
 * Every Chinese text names the English one that it was written to: a document in its first line, and a style.json in
 * `english`. When the English text changes, its name does too, and the Chinese one is older.
 */
const documents = [
  ...files("spec/*.md"),
  ...ids.flatMap((id) => files(`styles/${id}/*.md`)),
  "trials/loans.md",
].filter((one) => !one.endsWith("LICENSES.md"));
const manifests = ids.map((id) => `styles/${id}/style.json`);

const chinese = (path: string) => `site/content/zh/${path}`;
const mark = /^<!-- English: ([0-9a-f]+) -->\n+/;
const isJson = (path: string) => path.endsWith(".json");
const englishOf = (path: string) =>
  isJson(path)
    ? nameOf(JSON.stringify(sentencesOf(path.split("/")[1] ?? "", "en")))
    : nameOf(read(path));
const writtenTo = (path: string) =>
  isJson(path)
    ? readJson<{ english?: string }>(chinese(path)).english
    : mark.exec(read(chinese(path)))?.[1];

interface Waiting {
  path: string;
  state: "missing" | "older";
}
/** The English texts that have no Chinese one yet, or an older one. */
export const waiting = () =>
  [...documents, ...manifests].flatMap((path): Waiting[] => {
    if (!exists(chinese(path))) return [{ path, state: "missing" }];
    return writtenTo(path) === englishOf(path) ? [] : [{ path, state: "older" }];
  });

/** Notes that the Chinese text says what the English one says now. */
export function follows(path: string) {
  const file = join(root, chinese(path));
  const text = readFileSync(file, "utf8");
  const name = englishOf(path);
  writeFileSync(
    file,
    isJson(path)
      ? text.replace(/^\{\n(?: {2}"english": "\w+",\n)?/, `{\n  "english": "${name}",\n`)
      : `<!-- English: ${name} -->\n\n${text.replace(mark, "")}`,
  );
}
