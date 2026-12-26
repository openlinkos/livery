import type { Value } from "../model.ts";
import { files, read } from "./repository.ts";

/** The text between a bracket and the one that closes it. */
function inside(text: string, open: number): string {
  let depth = 0;
  for (let at = open; at < text.length; at++) {
    if (text[at] === "(") depth++;
    else if (text[at] === ")" && --depth === 0) return text.slice(open + 1, at);
  }
  return text.slice(open + 1);
}

/** The arguments of a function, split at the commas that no bracket holds. */
function split(text: string): string[] {
  const parts = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (letter === "," && depth === 0) parts.push("");
    else parts[parts.length - 1] += letter;
  }
  return parts.map((one) => one.trim());
}

/** Replaces each call of a function with what `by` makes of its arguments. */
function calls(text: string, name: string, by: (args: string[]) => string): string {
  const at = text.search(new RegExp(`(?<![\\w-])${name}\\(`));
  if (at < 0) return text;
  const open = at + name.length;
  const args = inside(text, open);
  return text.slice(0, at) + by(split(args)) + calls(text.slice(open + args.length + 2), name, by);
}

const colour =
  /^(#[0-9a-f]{3,8}|(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color|color-mix)\([\s\S]*\))$/i;

interface Declared {
  name: string;
  written: string;
  group: string;
  /** The comment that stands over it alone. */
  note?: string;
  file: string;
}

/**
 * Every custom property that a style declares on the root. A comment that begins with a line of strokes
 * stands over a group, and any other belongs to the value below it.
 */
function declared(id: string): Declared[] {
  const found = new Map<string, Declared>();
  for (const file of files(`styles/${id}/values/*.css`)) {
    // What a media query changes is a second value of the same name.
    const text = read(file).replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
    for (const block of text.matchAll(/:root\s*\{([^{}]*)\}/g)) {
      let group = "";
      let note: string | undefined;
      for (const [, comment, name, value] of (block[1] ?? "").matchAll(
        /\/\*([\s\S]*?)\*\/|(--[\w-]+)\s*:\s*([^;]+);/g,
      )) {
        if (comment !== undefined) {
          const words = comment.replace(/^[\s-]+|\s+$/g, "").replace(/\s+/g, " ");
          if (/^\s*--/.test(comment)) group = words;
          note = /^\s*--/.test(comment) ? undefined : words;
        } else if (name && value) {
          if (!found.has(name))
            found.set(name, {
              name,
              written: value.replace(/\s+/g, " ").trim(),
              group,
              ...(note && { note }),
              file,
            });
          note = undefined;
        }
      }
    }
  }
  return [...found.values()];
}

interface Group {
  title: string;
  text?: string;
  file: string;
  values: Value[];
}

/** The values of a style in the groups of its files. A colour is given for both modes with nothing left to look up. */
export function valuesOf(id: string, jobs: Record<string, string>) {
  const all = declared(id);
  const written = new Map(all.map((one) => [one.name, one.written]));
  const put = (value: string, mode: 0 | 1, depth = 0): string => {
    const chosen = calls(value, "light-dark", (args) => args[mode] ?? "");
    const next = calls(chosen, "var", ([name = "", other = ""]) => written.get(name) ?? other);
    return next === value || depth > 12 ? next : put(next, mode, depth + 1);
  };
  const jobOf = new Map(Object.entries(jobs).map(([job, name]) => [name, job]));
  const uses = files(`styles/${id}/{components,recipes,lib,values}/*.{css,ts,tsx}`).map((file) => ({
    file: file.slice(`styles/${id}/`.length),
    text: read(file),
  }));
  /** The files that use a value, or else the values that are made from it. */
  const usedBy = (name: string) => {
    const use = new RegExp(`(?<![\\w-])${name}(?![\\w-]|\\s*:)`);
    const other = uses.filter((one) => !declaredIn.has(one.file) && use.test(one.text));
    return other.length > 0
      ? other.map((one) => one.file)
      : all.filter((one) => use.test(one.written)).map((one) => one.name);
  };
  const declaredIn = new Set(all.map((one) => one.file.slice(`styles/${id}/`.length)));
  const groups: Group[] = [];
  for (const one of all) {
    const [light, dark] = [put(one.written, 0), put(one.written, 1)];
    // The comment over a group is its name, a colon, and what is to be said about it.
    const [, title = one.group, text] = /^([^:]{2,40}): ([\s\S]+)$/.exec(one.group) ?? [];
    const last = groups.at(-1);
    const group: Group =
      last && last.title === title && last.file === one.file
        ? last
        : { title, ...(text && { text }), file: one.file, values: [] };
    if (group !== last) groups.push(group);
    const job = jobOf.get(one.name);
    group.values.push({
      name: one.name,
      written: one.written,
      usedBy: job ? [] : usedBy(one.name),
      ...(job && { job }),
      ...(one.note && { note: one.note }),
      ...(colour.test(light) && colour.test(dark) && { light, dark }),
    });
  }
  return groups;
}
