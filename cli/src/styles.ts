import { join } from "node:path";
import type { Files } from "./archive.ts";
import { content } from "./content.ts";
import { readJson } from "./files.ts";

/** Whether a style can do something: it can, it cannot, or people get there in another way. */
export type Can = "has" | { "has-not": string } | { "stands-in": string };

export interface Manifest {
  spec: number;
  id: string;
  name: string;
  version: string;
  summary: string;
  for: string[];
  notFor: string[];
  signature: string;
  prefix: string;
  css: string;
  /** Where things stand and what they mean, one sentence for each. */
  decisions?: Record<string, string>;
  /** By the names in `spec/capabilities.json`. Versions before 1.2 of Ledger and 1.1 of Docket do not say it. */
  capabilities?: Record<string, Can>;
  promises?: { mainAction?: string };
  /** What `fonts/` holds. Fonts of the system are not among them. */
  fonts?: { family: string; files: string[] }[];
  values: Record<string, string>;
  components: Record<string, string>;
  own: Record<string, { file: string; what: string }>;
  without?: Record<string, string>;
  recipes: Record<string, string>;
  example: string;
}

export interface Style {
  folder: string;
  manifest: Manifest;
}

export const styleAt = (folder: string): Style => ({
  folder,
  manifest: readJson<Manifest>(join(folder, "style.json")),
});

export const textIn = (files: Files, path: string) => files.get(path)?.toString("utf8") ?? "";
export const manifestIn = (files: Files) => JSON.parse(textIn(files, "style.json")) as Manifest;

/** Something of a style that has a name: a recipe, a component, or what only this style has. */
export interface Part {
  name: string;
  kind: "recipe" | "component" | "own";
  what: string;
  zh: string;
  aliases: string[];
  /** Relative to the folder of the style. */
  file: string;
  /** How it is called in the source. */
  export: string;
}

export function partsOf(manifest: Manifest): Part[] {
  const place = (at: string) => {
    const [file = "", name = ""] = at.split("#");
    return { file, export: name };
  };
  const known = (kind: "recipe" | "component", all: Record<string, string>) =>
    Object.entries(all).map(([name, at]) => {
      const entry = content.entries.find((one) => one.name === name && one.kind === kind);
      const { what = "", zh = "", aliases = [] } = entry ?? {};
      return { name, kind, what, zh, aliases, ...place(at) };
    });
  return [
    ...known("recipe", manifest.recipes),
    ...known("component", manifest.components),
    ...Object.entries(manifest.own).map(([name, one]) => ({
      name,
      kind: "own" as const,
      what: one.what,
      zh: "",
      aliases: [],
      ...place(one.file),
    })),
  ];
}

export interface Section {
  title: string;
  level: number;
  text: string;
}
/** The sections of a Markdown document, each without those below it. */
export function sectionsOf(markdown: string): Section[] {
  const found: Section[] = [];
  let isCode = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*```/.test(line)) isCode = !isCode;
    const [, marks, title] = (!isCode && /^(#+) (.+)$/.exec(line)) || [];
    if (marks && title) found.push({ title, level: marks.length, text: "" });
    else if (found.length > 0) (found.at(-1) as Section).text += `${line}\n`;
  }
  return found.map((one) => ({ ...one, text: one.text.trim() }));
}
/** A section with everything below it. */
export function sectionOf(markdown: string, title: string): string | undefined {
  const all = sectionsOf(markdown);
  const at = all.findIndex((one) => one.title.replace(/^\d+\.? /, "") === title);
  const head = all[at];
  if (!head) return undefined;
  const parts = [head.text];
  for (const one of all.slice(at + 1)) {
    if (one.level <= head.level) break;
    parts.push(`${"#".repeat(one.level)} ${one.title}\n\n${one.text}`);
  }
  return parts.join("\n\n").trim();
}
