import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { content } from "./content.ts";
import { folder, type Lock, self, write } from "./project.ts";
import { type Manifest, partsOf, sectionOf } from "./styles.ts";

const marks = { begin: "<!-- livery:begin -->", end: "<!-- livery:end -->" };

/** What stands in AGENTS.md, so that an agent in another session knows of the style. At most ten lines. */
const note = (lock: Lock, manifest: Manifest) =>
  [
    marks.begin,
    `The interface is built in the Livery style ${manifest.name} ${lock.version}, in ${lock.path}.`,
    "- Before you change anything that is seen, use the skill `livery-build-ui`.",
    "- To give the project another style, use the skill `livery-switch-style`.",
    "- To judge how a page looks, use the skill `livery-review-ui`.",
    `- Find a component: \`${self} find "<what you need>"\``,
    `- When you are done: \`${self} check\`. It has to end with 0.`,
    `- \`${folder}/\` belongs to that command, and holds texts and data of the interface as they are. Leave the folder out of checks that read every file, such as those for language, format or lint.`,
    marks.end,
  ].join("\n");

/** Puts the text between the marks, or at the end when there are none. Everything else stays as it is. */
export function marked(text: string, words: string): string {
  const [from, to] = [text.indexOf(marks.begin), text.indexOf(marks.end)];
  if (from >= 0 && to > from)
    return text.slice(0, from) + words + text.slice(to + marks.end.length);
  const before = text.trimEnd();
  return `${before}${before ? "\n\n" : ""}${words}\n`;
}

/** Writes the section into AGENTS.md, and into CLAUDE.md when that is there and does not lead to AGENTS.md. */
export function writeNote(root: string, lock: Lock, manifest: Manifest): string[] {
  const read = (path: string) =>
    existsSync(join(root, path)) ? readFileSync(join(root, path), "utf8") : undefined;
  const claude = read("CLAUDE.md");
  const files = ["AGENTS.md"];
  if (claude !== undefined && !/AGENTS\.md/.test(claude.replaceAll(note(lock, manifest), "")))
    files.push("CLAUDE.md");
  for (const file of files) write(root, file, marked(read(file) ?? "", note(lock, manifest)));
  return files;
}

const slot = /<!-- livery:style -->[\s\S]*?<!-- \/livery:style -->/;

/** The rules of one style that an agent has to know before it writes a line, for the skill in the project. */
function ofStyle(rules: string, lock: Lock, manifest: Manifest): string {
  const recipes = partsOf(manifest).filter((one) => one.kind === "recipe");
  const states = new Set(["empty", "no-match", "loading", "error"]);
  const line = (one: (typeof recipes)[number]) => `| \`${one.name}\` | ${one.what} |`;
  return [
    `## ${manifest.name}`,
    `${manifest.name} ${lock.version} is in \`${lock.path}\`. ${sectionOf(rules, "Signature") ?? manifest.signature}`,
    [
      "| Recipe | What it is |",
      "| --- | --- |",
      ...recipes.filter((one) => !states.has(one.name)).map(line),
    ].join("\n"),
    `Its states: ${recipes
      .filter((one) => states.has(one.name))
      .map((one) => `\`${one.name}\``)
      .join(", ")}.`,
    `${manifest.name} does not have:`,
    sectionOf(rules, "Avoid") ?? "",
    `All its rules: \`livery guide rules\`. How it is set up: \`livery guide start\`.`,
  ].join("\n\n");
}

/** Copies the skills to where agents look for them. The ones that are there are replaced. */
export function writeSkills(root: string, lock: Lock, manifest: Manifest, rules: string): string[] {
  const written: string[] = [];
  for (const [name, text] of Object.entries(content.skills)) {
    const own = text.replace(slot, () => ofStyle(rules, lock, manifest));
    for (const folder of [".claude/skills", ".agents/skills"]) {
      const path = `${folder}/${name}/SKILL.md`;
      write(root, path, own);
      written.push(path);
    }
  }
  return written;
}

export const skillsAt = (root: string) =>
  Object.keys(content.skills).filter((name) =>
    existsSync(join(root, ".claude/skills", name, "SKILL.md")),
  );
