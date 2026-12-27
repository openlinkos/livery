import { lexer, type Tokens } from "marked";
import type { FolderPart, Language, Text } from "../model.ts";
import { place } from "./links.ts";
import { plain, sections, tables, titled } from "./markdown.ts";
import { exists, read, readJson, textOf } from "./repository.ts";

/** The files of a style, from the drawing of its folder in spec/style.md. */
export function folderOf(language: Language, style?: string): FolderPart[] {
  const text = textOf("spec/style.md", language);
  const drawing = /```\n<style>\/\n([\s\S]*?)```/.exec(text.markdown)?.[1] ?? "";
  const pages: Record<string, string> = {
    "style.json": "",
    "RATIONALE.md": "/rationale",
    "RULES.md": "/rules",
    "CHANGES.md": "/changes",
    "AUDIT.md": "/checks",
    "values/": "/values",
    "components/": "/components",
    "recipes/": "/recipes",
  };
  return drawing
    .trim()
    .split("\n")
    .map((line) => {
      const [, file = "", what = ""] = /^\s*(\S+)\s+(.+)$/.exec(line) ?? [];
      const page = pages[file];
      return {
        file,
        what,
        language: text.language,
        ...(style && page !== undefined && { to: place(`/styles/${style}${page}`, language) }),
      };
    });
}

/** The table of spec/replace.md that says when a change of style is complete. */
export function completeOf(language: Language) {
  const text = textOf("spec/replace.md", language);
  const table = tables(text.markdown).at(-1);
  if (!table) throw new Error("spec/replace.md has no table.");
  return { ...table, language: text.language };
}

/** What was measured when a style was replaced in an application, from the tables in trials/loans.md. */
export function trialOf(language: Language) {
  const path = "trials/loans.md";
  const wanted = {
    time: "Time from start to report",
    tokens: "Tokens, as reported",
    files: "Files and lines changed",
    data: "Changed in the data",
    tests: "Files of tests that were changed",
    passed: "Tests that passed at the end",
    left: "Values, components and packages of the old style left",
  };
  const rows = (markdown: string) => tables(markdown).flatMap((one) => one.rows);
  const english = rows(read(path));
  const text = textOf(path, language);
  // An older text can have other rows.
  const own = text.behind ? english : rows(text.markdown);
  const at = (label: string) => {
    const index = english.findIndex(([name]) => name?.startsWith(label));
    const found = own[index]?.slice(1);
    if (!found?.length) throw new Error(`${path} has no row "${label}".`);
    return found;
  };
  const measured = Object.fromEntries(
    Object.entries(wanted).map(([name, label]) => [name, at(label)]),
  ) as Record<keyof typeof wanted, string[]>;
  return { measured, language: text.behind ? ("en" as const) : text.language };
}

export interface Rule {
  number: number;
  markdown: string;
}

/** The numbered rules of a style. */
export function rulesOf(id: string, language: Language): { rules: Rule[]; language: Language } {
  const text = textOf(`styles/${id}/RULES.md`, language);
  // The rules are in the third part of the document, whatever it is called in this language.
  const rules = sections(titled(text.markdown).body).sections.flatMap(({ markdown }) =>
    lexer(markdown)
      .filter((one): one is Tokens.List => one.type === "list" && one.ordered)
      .flatMap((list) =>
        list.items.map((item, index) => ({
          number: Number(list.start || 1) + index,
          markdown: item.text.trim(),
        })),
      ),
  );
  // The list at the end, "When you are done", begins at 1 again.
  const found = new Map<number, Rule>();
  for (const rule of rules) if (!found.has(rule.number)) found.set(rule.number, rule);
  return {
    rules: [...found.values()].sort((a, b) => a.number - b.number),
    language: text.language,
  };
}

/** The rules that name a part, by its name in the source. */
export function rulesAbout(id: string, name: string, language: Language) {
  // The English text decides which they are, because a name stands in both.
  const named = new Set(
    rulesOf(id, "en")
      .rules.filter((rule) =>
        [...rule.markdown.matchAll(/`([^`]+)`|```[\s\S]*?```/g)].some(([code]) =>
          new RegExp(`(?<![\\w-])${name}(?![\\w-])`).test(code),
        ),
      )
      .map((rule) => rule.number),
  );
  const all = rulesOf(id, language);
  return { rules: all.rules.filter((rule) => named.has(rule.number)), language: all.language };
}

const lead = /^\*\*(.+?)[.。]\*\*\s*/;
/** Paragraphs of the page composition in a rationale that begin with the name of a recipe. */
function paragraphsOf(text: Text): { name: string; markdown: string }[] {
  const third = sections(text.markdown).sections.find((one) => one.title.startsWith("3."));
  return (third?.markdown ?? "")
    .split(/\n{2,}/)
    .reduce<{ name: string; markdown: string }[]>((all, one) => {
      const name = lead.exec(one)?.[1];
      if (name) all.push({ name: name.toLowerCase(), markdown: one.replace(lead, "") });
      else if (all.length > 0) (all.at(-1) as { markdown: string }).markdown += `\n\n${one}`;
      return all;
    }, []);
}
/** What a style says about the composition of one recipe, or nothing when its rationale has no paragraph for it. */
export function answerOf(id: string, recipe: string, language: Language): Text | undefined {
  const path = `styles/${id}/RATIONALE.md`;
  const names = paragraphsOf(textOf(path, "en")).map((one) => one.name.replaceAll("-", " "));
  const wanted = recipe.replaceAll("-", " ").replace(/ page$/, "");
  const index = names.findIndex((name) =>
    name.split(/, | and /).some((one) => one.replace(/ page$/, "") === wanted),
  );
  const text = textOf(path, language);
  const markdown = index < 0 ? undefined : paragraphsOf(text)[index]?.markdown;
  return markdown ? { ...text, markdown } : undefined;
}

/** The questions of the specification about one recipe. */
export function questionsOf(recipe: string, language: Language): string[] {
  const text = textOf("spec/recipes.md", language).markdown;
  for (const { title, markdown } of sections(text).sections) {
    const names = plain(title).split(/, |、/);
    if (!names.includes(recipe)) continue;
    const items = lexer(markdown)
      .filter((one): one is Tokens.List => one.type === "list")
      .flatMap((list) => list.items.map((item) => item.text));
    // Several recipes share the last section, and each has the line that begins with its name.
    return names.length > 1 ? items.filter((one) => one.startsWith(`\`${recipe}\``)) : items;
  }
  return [];
}

/** The eighteen questions by which styles differ, by their names in style.json. */
export const differencesOf = (language: Language): Record<string, string> =>
  Object.fromEntries(
    (tables(textOf("spec/difference.md", language).markdown)[0]?.rows ?? []).map(
      ([name = "", question = ""]) => [plain(name), question],
    ),
  );

/** What people can do in every style, by the kinds of page, from spec/capabilities.md. */
export function capabilitiesOf(language: Language) {
  const listed = readJson<{ capabilities: { id: string; what: string; required: boolean }[] }>(
    "spec/capabilities.json",
  ).capabilities;
  const list = sections(textOf("spec/capabilities.md", language).markdown).sections.at(-1);
  return sections(list?.markdown ?? "", 3).sections.map(({ title, markdown }) => {
    const lines = tables(markdown)
      .flatMap((one) => one.rows)
      .flatMap(([cell = "", what = ""]) => {
        const name = plain(cell);
        const found = listed.find((one) => one.id === name);
        return found ? [{ name, what: what.replace(/\.$/, ""), required: found.required }] : [];
      });
    return { title, recipe: lines[0]?.name.split(".")[0], lines };
  });
}

/** The checks of the specification, by their numbers. */
export function checksOf(language: Language) {
  const text = textOf("spec/checks.md", language);
  return {
    language: text.language,
    groups: sections(text.markdown)
      .sections.map(({ title, markdown }) => ({
        title,
        checks: tables(markdown)
          .flatMap((one) => one.rows)
          .map(([number, what = "", passed = "", who = ""]) => ({
            number: Number(number),
            what,
            passed,
            who,
          })),
      }))
      .filter((one) => one.checks.length > 0),
  };
}

/** What AUDIT.md of a style says about each check. */
export function auditOf(id: string, language: Language) {
  const read = (text: Text) => {
    const { before, sections: parts } = sections(titled(text.markdown).body);
    const results = new Map<number, { result: string; by: string }>();
    let rest = "";
    for (const part of parts) {
      // A section with the numbers of the checks fills the table of the page. Another one stands as it is.
      const rows = tables(part.markdown).flatMap((one) => one.rows);
      const numbered = rows.length > 0 && rows.every(([number]) => /^\d+$/.test(number ?? ""));
      if (!numbered) {
        rest += `## ${part.title}\n\n${part.markdown}\n\n`;
        continue;
      }
      for (const [number, result = "", by = ""] of rows)
        results.set(Number(number), { result, by });
    }
    return { before, results, rest: rest.trim() };
  };
  const path = `styles/${id}/AUDIT.md`;
  const text = textOf(path, language);
  const found = read(text);
  const english = read(textOf(path, "en"));
  return {
    text,
    lead: { ...text, markdown: found.before },
    results: found.results,
    ...(found.rest && { rest: { ...text, markdown: found.rest } }),
    done: [...english.results.values()].filter((one) => !/^not done/i.test(one.result)).length,
  };
}

/** The versions in a CHANGES.md, the newest first, with the day of each. */
export function changesOf(path: string, language: Language) {
  if (!exists(path)) return [];
  const english = sections(titled(read(path)).body).sections;
  const text = textOf(path, language);
  return sections(titled(text.markdown).body).sections.map(({ title, markdown }, index) => {
    const [, version = title, day = ""] =
      /^(?:Version )?(\S+?), (.+)$/.exec(english[index]?.title ?? "") ?? [];
    return {
      version,
      date: new Date(`${day} UTC`).toISOString().slice(0, 10),
      text: { ...text, markdown },
    };
  });
}
