import { lexer, type Token, type Tokens } from "marked";

/** The anchor of a heading. Chinese characters stay, because an address may hold them. */
export const anchor = (words: string) =>
  words
    .toLowerCase()
    .replace(/`/g, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, "-")
    .replace(/^-|-$/g, "");

/** The words of a piece of Markdown without its marks. */
export const plain = (markdown: string): string =>
  markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<(https?:[^>]+)>/g, "$1")
    .replace(/[`*]/g, "");

export interface Section {
  title: string;
  level: number;
  markdown: string;
}

/** The title of a document, and the rest of it. */
export function titled(markdown: string): { title: string; body: string } {
  const [, title = "", body = ""] = /^# (.+)\n([\s\S]*)$/.exec(markdown.trim()) ?? [];
  return title ? { title, body: body.trim() } : { title: "", body: markdown.trim() };
}

/** The parts of a text under the headings of one level, and what stands before the first of them. */
export function sections(markdown: string, level = 2): { before: string; sections: Section[] } {
  const found: Section[] = [];
  let before = "";
  for (const token of lexer(markdown)) {
    const heading = token.type === "heading" ? (token as Tokens.Heading) : undefined;
    if (heading && heading.depth === level)
      found.push({ title: heading.text, level, markdown: "" });
    else {
      const last = found.at(-1);
      if (last) last.markdown += token.raw;
      else before += token.raw;
    }
  }
  return {
    before: before.trim(),
    sections: found.map((one) => ({ ...one, markdown: one.markdown.trim() })),
  };
}

/** The number that stands before a point of a list. The lexer keeps only that of the first one, and a list can skip some. */
export const numberOf = (item: Tokens.ListItem): number | undefined => {
  const number = /^\s*(\d+)[.)]/.exec(item.raw)?.[1];
  return number === undefined ? undefined : Number(number);
};

/** The rows of every table in a text, each cell as Markdown. */
export const tables = (markdown: string): { head: string[]; rows: string[][] }[] =>
  lexer(markdown)
    .filter((one): one is Tokens.Table => one.type === "table")
    .map((table) => ({
      head: table.header.map((cell) => cell.text),
      rows: table.rows.map((row) => row.map((cell) => cell.text)),
    }));

/** The headings that the menu of a page leads to. */
export const headings = (markdown: string, levels = [2]) =>
  lexer(markdown)
    .filter((one: Token): one is Tokens.Heading => one.type === "heading")
    .filter((one) => levels.includes(one.depth))
    .map((one) => ({ id: anchor(one.text), label: plain(one.text) }));

const isOutside = (href: string) => /^(https?:|mailto:|#)/.test(href);

/** The path in the repository to which a link in a file leads. */
export function pathOf(href: string, file: string): { path: string; hash: string } | undefined {
  if (isOutside(href)) return undefined;
  const url = new URL(href, `file:///${file}`);
  return { path: decodeURI(url.pathname).slice(1), hash: decodeURI(url.hash) };
}

/** The same text with every link given by `lead`. */
export const withLinks = (markdown: string, lead: (href: string) => string) =>
  markdown.replace(
    /(\]\()([^)\s]+)(\))/g,
    (_, open, href, close) => `${open}${lead(href)}${close}`,
  );
